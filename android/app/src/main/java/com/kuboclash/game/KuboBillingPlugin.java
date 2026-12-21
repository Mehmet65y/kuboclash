package com.kuboclash.game;

import android.app.Activity;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONException;

@CapacitorPlugin(name = "KuboBilling")
public class KuboBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient billingClient;
    private final Map<String, ProductDetails> cachedDetails = new ConcurrentHashMap<>();
    private final Object purchaseLock = new Object();
    private PluginCall pendingPurchaseCall;
    private boolean pendingConsumable;
    private String pendingProductId;

    @Override
    public void load() {
        super.load();
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(
                PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
            )
            .build();
    }

    @Override
    protected void handleOnDestroy() {
        if (billingClient != null && billingClient.isReady()) {
            billingClient.endConnection();
        }
        super.handleOnDestroy();
    }

    private interface ConnectionCallback {
        void onReady();
        void onError(String message);
    }

    private void ensureConnected(ConnectionCallback callback) {
        if (billingClient == null) {
            callback.onError("Billing client unavailable");
            return;
        }
        if (billingClient.isReady()) {
            callback.onReady();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            private boolean handled = false;

            @Override
            public void onBillingSetupFinished(@NonNull BillingResult billingResult) {
                if (handled) return;
                handled = true;
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    callback.onReady();
                } else {
                    callback.onError("Google Play Billing bağlantısı kurulamadı.");
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                if (!handled) {
                    handled = true;
                    callback.onError("Google Play Billing bağlantısı kesildi.");
                    return;
                }
                rejectPendingPurchase("Google Play Billing bağlantısı kesildi.");
            }
        });
    }

    @PluginMethod
    public void getProducts(PluginCall call) {
        JSArray productIdsArray = call.getArray("productIds");
        if (productIdsArray == null || productIdsArray.length() == 0) {
            JSObject res = new JSObject();
            res.put("products", new JSArray());
            call.resolve(res);
            return;
        }

        List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
        for (int i = 0; i < productIdsArray.length(); i++) {
            try {
                String sku = productIdsArray.getString(i);
                if (sku != null && !sku.trim().isEmpty()) {
                    productList.add(
                        QueryProductDetailsParams.Product.newBuilder()
                            .setProductId(sku.trim())
                            .setProductType(BillingClient.ProductType.INAPP)
                            .build()
                    );
                }
            } catch (JSONException ignored) {
                // Skip invalid entry
            }
        }

        if (productList.isEmpty()) {
            JSObject res = new JSObject();
            res.put("products", new JSArray());
            call.resolve(res);
            return;
        }

        ensureConnected(new ConnectionCallback() {
            @Override
            public void onReady() {
                QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                    .setProductList(productList)
                    .build();
                billingClient.queryProductDetailsAsync(params, (billingResult, queryProductDetailsResult) -> {
                    if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        call.reject("Google Play ürün listesi alınamadı.");
                        return;
                    }
                    List<ProductDetails> productDetailsList = queryProductDetailsResult != null
                        ? queryProductDetailsResult.getProductDetailsList()
                        : null;
                    JSArray products = new JSArray();
                    if (productDetailsList != null) {
                        for (ProductDetails details : productDetailsList) {
                            cachedDetails.put(details.getProductId(), details);
                            ProductDetails.OneTimePurchaseOfferDetails offer =
                                details.getOneTimePurchaseOfferDetails();
                            if (offer != null) {
                                JSObject item = new JSObject();
                                item.put("productId", details.getProductId());
                                item.put("localizedPrice", offer.getFormattedPrice());
                                products.put(item);
                            }
                        }
                    }
                    JSObject res = new JSObject();
                    res.put("products", products);
                    call.resolve(res);
                });
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void purchaseProduct(PluginCall call) {
        String productId = call.getString("productId");
        boolean consumable = Boolean.TRUE.equals(call.getBoolean("consumable", false));
        if (productId == null || productId.trim().isEmpty()) {
            call.reject("productId is required");
            return;
        }
        String trimmedId = productId.trim();

        synchronized (purchaseLock) {
            if (pendingPurchaseCall != null) {
                call.reject("Başka bir satın alma işlemi devam ediyor.");
                return;
            }
            pendingPurchaseCall = call;
            pendingConsumable = consumable;
            pendingProductId = trimmedId;
        }

        ensureConnected(new ConnectionCallback() {
            @Override
            public void onReady() {
                ProductDetails cached = cachedDetails.get(trimmedId);
                if (cached != null) {
                    launchFlow(cached);
                    return;
                }
                QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(trimmedId)
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build();
                QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                    .setProductList(Collections.singletonList(product))
                    .build();
                billingClient.queryProductDetailsAsync(params, (billingResult, queryProductDetailsResult) -> {
                    List<ProductDetails> list = queryProductDetailsResult != null
                        ? queryProductDetailsResult.getProductDetailsList()
                        : null;
                    if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK
                        || list == null
                        || list.isEmpty()) {
                        rejectPendingPurchase(
                            "Ürün Google Play'de bulunamadı: " + trimmedId
                        );
                        return;
                    }
                    ProductDetails details = list.get(0);
                    cachedDetails.put(trimmedId, details);
                    launchFlow(details);
                });
            }

            @Override
            public void onError(String message) {
                rejectPendingPurchase(message);
            }
        });
    }

    private void launchFlow(ProductDetails details) {
        Activity activity = getActivity();
        if (activity == null) {
            rejectPendingPurchase("Activity unavailable");
            return;
        }
        BillingFlowParams.ProductDetailsParams productDetailsParams =
            BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(details)
                .build();
        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(productDetailsParams))
            .build();

        activity.runOnUiThread(() -> {
            BillingResult result = billingClient.launchBillingFlow(activity, flowParams);
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
                    rejectPendingPurchase("Purchase cancelled");
                } else {
                    rejectPendingPurchase("Ödeme ekranı açılamadı.");
                }
            }
        });
    }

    @Override
    public void onPurchasesUpdated(
        @NonNull BillingResult billingResult,
        @Nullable List<Purchase> purchases
    ) {
        int code = billingResult.getResponseCode();
        if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            rejectPendingPurchase("Purchase cancelled");
            return;
        }
        if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            // ADR-0004 / SEC-P1-02: Recover unconsumed/unacknowledged purchase instead of dead-ending
            String retryProductId;
            synchronized (purchaseLock) {
                retryProductId = pendingProductId;
            }
            if (retryProductId != null) {
                QueryPurchasesParams qParams = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build();
                billingClient.queryPurchasesAsync(qParams, (qRes, existing) -> {
                    if (qRes.getResponseCode() == BillingClient.BillingResponseCode.OK && existing != null) {
                        for (Purchase p : existing) {
                            if (p.getProducts().contains(retryProductId)
                                && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                                resolvePendingPurchase(p);
                                return;
                            }
                        }
                    }
                    rejectPendingPurchase("Bu ürün zaten sahip olunan bekleyen bir satın almaya sahip; Geri Yükle ile tamamla.");
                });
                return;
            }
            rejectPendingPurchase("Bu ürün zaten mevcut.");
            return;
        }
        if (code != BillingClient.BillingResponseCode.OK || purchases == null || purchases.isEmpty()) {
            rejectPendingPurchase("Satın alma tamamlanamadı.");
            return;
        }

        String expectedProductId;
        synchronized (purchaseLock) {
            expectedProductId = pendingProductId;
        }
        // ADR-0004 / SEC-P1-02: Emit foreground PENDING -> PURCHASED updates when no checkout call is active
        if (expectedProductId == null) {
            for (Purchase p : purchases) {
                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    JSObject ev = new JSObject();
                    ev.put("productId", p.getProducts().isEmpty() ? "" : p.getProducts().get(0));
                    ev.put("orderId", p.getOrderId() != null ? p.getOrderId() : "");
                    ev.put("purchaseToken", p.getPurchaseToken());
                    ev.put("purchaseState", "purchased");
                    ev.put("acknowledged", p.isAcknowledged());
                    notifyListeners("purchaseUpdated", ev);
                }
            }
            return;
        }
        Purchase matched = null;
        for (Purchase p : purchases) {
            if (expectedProductId != null && p.getProducts().contains(expectedProductId)) {
                matched = p;
                break;
            }
        }
        if (matched == null) {
            rejectPendingPurchase("Satın alınan ürün eşleştirilemedi.");
            return;
        }

        if (matched.getPurchaseState() == Purchase.PurchaseState.PENDING) {
            rejectPendingPurchase("Ödeme onay bekliyor; tamamlandığında Geri Yükle ile alabilirsin.");
            return;
        }
        if (matched.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
            rejectPendingPurchase("Satın alma onaylanmadı.");
            return;
        }

        final Purchase finalPurchase = matched;
        resolvePendingPurchase(finalPurchase);
    }

    private void resolvePendingPurchase(Purchase purchase) {
        PluginCall call;
        String fallbackProductId;
        synchronized (purchaseLock) {
            call = pendingPurchaseCall;
            fallbackProductId = pendingProductId;
            pendingPurchaseCall = null;
            pendingProductId = null;
            pendingConsumable = false;
        }
        if (call == null) return;
        String resolvedProductId = "";
        if (fallbackProductId != null && purchase.getProducts().contains(fallbackProductId)) {
            resolvedProductId = fallbackProductId;
        } else if (!purchase.getProducts().isEmpty()) {
            resolvedProductId = purchase.getProducts().get(0);
        } else if (fallbackProductId != null) {
            resolvedProductId = fallbackProductId;
        }
        JSObject res = new JSObject();
        res.put("productId", resolvedProductId);
        res.put("orderId", purchase.getOrderId() != null ? purchase.getOrderId() : "");
        res.put("purchaseToken", purchase.getPurchaseToken());
        res.put("purchaseState", "purchased");
        res.put("acknowledged", purchase.isAcknowledged());
        call.resolve(res);
    }

    @PluginMethod
    public void finishPurchase(PluginCall call) {
        String purchaseToken = call.getString("purchaseToken");
        boolean consumable = Boolean.TRUE.equals(call.getBoolean("consumable", false));
        if (purchaseToken == null || purchaseToken.trim().isEmpty()) {
            call.reject("purchaseToken is required");
            return;
        }
        String trimmedToken = purchaseToken.trim();

        ensureConnected(new ConnectionCallback() {
            @Override
            public void onReady() {
                if (consumable) {
                    ConsumeParams consumeParams = ConsumeParams.newBuilder()
                        .setPurchaseToken(trimmedToken)
                        .build();
                    billingClient.consumeAsync(consumeParams, (consumeResult, outToken) -> {
                        if (consumeResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                            JSObject res = new JSObject();
                            res.put("ok", true);
                            res.put("purchaseToken", outToken != null ? outToken : trimmedToken);
                            call.resolve(res);
                        } else {
                            call.reject("Satın alma tüketilemedi.");
                        }
                    });
                } else {
                    AcknowledgePurchaseParams ackParams = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(trimmedToken)
                        .build();
                    billingClient.acknowledgePurchase(ackParams, ackResult -> {
                        if (ackResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                            JSObject res = new JSObject();
                            res.put("ok", true);
                            res.put("purchaseToken", trimmedToken);
                            call.resolve(res);
                        } else {
                            call.reject("Satın alma onaylanamadı.");
                        }
                    });
                }
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    private void rejectPendingPurchase(String message) {
        PluginCall call;
        synchronized (purchaseLock) {
            call = pendingPurchaseCall;
            pendingPurchaseCall = null;
            pendingProductId = null;
            pendingConsumable = false;
        }
        if (call != null) {
            call.reject(message);
        }
    }

    @PluginMethod
    public void restorePurchases(PluginCall call) {
        ensureConnected(new ConnectionCallback() {
            @Override
            public void onReady() {
                QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build();
                billingClient.queryPurchasesAsync(params, (billingResult, purchases) -> {
                    if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        call.reject("Satın alımlar geri yüklenemedi.");
                        return;
                    }
                    JSArray productIds = new JSArray();
                    JSArray purchaseList = new JSArray();
                    JSArray pendingProductIds = new JSArray();
                    int pendingCount = 0;
                    if (purchases != null) {
                        for (Purchase purchase : purchases) {
                            int state = purchase.getPurchaseState();
                            if (state == Purchase.PurchaseState.PURCHASED) {
                                String orderId = purchase.getOrderId() != null ? purchase.getOrderId() : "";
                                String token = purchase.getPurchaseToken();
                                boolean acknowledged = purchase.isAcknowledged();
                                for (String sku : purchase.getProducts()) {
                                    productIds.put(sku);
                                    JSObject item = new JSObject();
                                    item.put("productId", sku);
                                    item.put("orderId", orderId);
                                    item.put("purchaseToken", token);
                                    item.put("acknowledged", acknowledged);
                                    purchaseList.put(item);
                                }
                            } else if (state == Purchase.PurchaseState.PENDING) {
                                pendingCount++;
                                for (String sku : purchase.getProducts()) {
                                    pendingProductIds.put(sku);
                                }
                            }
                        }
                    }
                    JSObject res = new JSObject();
                    res.put("productIds", productIds);
                    res.put("purchases", purchaseList);
                    res.put("pendingCount", pendingCount);
                    res.put("pendingProductIds", pendingProductIds);
                    call.resolve(res);
                });
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }
}
