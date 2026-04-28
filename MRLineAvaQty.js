var MRLineAvaQty = (function () {
    "use strict";

    var CONFIG = {
        productField: "ctkyelo_product",
        availableQtyField: "ctk_availableqty",

        // Change this to your warehouse field on Material Request Line
        warehouseField: "ctkyelo_fromwarehouse",

        // Product Inventory table + fields
        productInventoryEntity: "msdyn_productinventory",
        productInventoryProductLookup: "_msdyn_product_value",
        productInventoryWarehouseLookup: "_msdyn_warehouse_value",

        // Usually this is the on-hand field in Product Inventory
        // If it doesn't work in your environment, change it to: msdyn_quantityonhand
        productInventoryQtyField: "msdyn_qtyonhand"
    };

    function onLoad(executionContext) {
        var formContext = executionContext.getFormContext();

        var productAttr = formContext.getAttribute(CONFIG.productField);
        if (productAttr) {
            productAttr.addOnChange(onProductOrWarehouseChange);
        }

        var warehouseAttr = formContext.getAttribute(CONFIG.warehouseField);
        if (warehouseAttr) {
            warehouseAttr.addOnChange(onProductOrWarehouseChange);
        }

        // If product already has value on load, fill Available Qty
        fillAvailableQty(formContext);
    }

    function onProductOrWarehouseChange(executionContext) {
        var formContext = executionContext.getFormContext();
        fillAvailableQty(formContext);
    }

    function fillAvailableQty(formContext) {
        formContext.ui.clearFormNotification("MR_AVAILABLE_QTY");

        var productAttr = formContext.getAttribute(CONFIG.productField);
        var availableQtyAttr = formContext.getAttribute(CONFIG.availableQtyField);

        if (!productAttr || !availableQtyAttr) {
            return;
        }

        var productValue = productAttr.getValue();

        if (!productValue || productValue.length === 0) {
            availableQtyAttr.setValue(null);
            availableQtyAttr.setSubmitMode("always");
            return;
        }

        var productId = productValue[0].id.replace(/[{}]/g, "");

        var filter = CONFIG.productInventoryProductLookup + " eq " + productId + " and statecode eq 0";

        var warehouseAttr = formContext.getAttribute(CONFIG.warehouseField);
        if (warehouseAttr && warehouseAttr.getValue() && warehouseAttr.getValue().length > 0) {
            var warehouseId = warehouseAttr.getValue()[0].id.replace(/[{}]/g, "");
            filter += " and " + CONFIG.productInventoryWarehouseLookup + " eq " + warehouseId;
        }

        var query =
            "?$select=" + CONFIG.productInventoryQtyField +
            "&$filter=" + filter;

        Xrm.WebApi.retrieveMultipleRecords(CONFIG.productInventoryEntity, query).then(
            function success(result) {
                var totalQty = 0;

                if (result.entities.length > 0) {
                    for (var i = 0; i < result.entities.length; i++) {
                        var row = result.entities[i];
                        var qty = row[CONFIG.productInventoryQtyField];

                        if (qty !== null && qty !== undefined) {
                            totalQty += parseFloat(qty);
                        }
                    }
                }

                availableQtyAttr.setValue(totalQty);
                availableQtyAttr.setSubmitMode("always");
            },
            function error(err) {
                availableQtyAttr.setValue(null);
                availableQtyAttr.setSubmitMode("always");

                formContext.ui.setFormNotification(
                    "Unable to get Available Qty from Product Inventory. " + err.message,
                    "ERROR",
                    "MR_AVAILABLE_QTY"
                );
            }
        );
    }

    return {
        onLoad: onLoad,
        onProductOrWarehouseChange: onProductOrWarehouseChange
    };
})();