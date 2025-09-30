sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/model/json/JSONModel"
], function(UIComponent, JSONModel) {
  "use strict";
  return UIComponent.extend("project3.Component", {
    metadata: { manifest: "json" },
    init: function() {
      UIComponent.prototype.init.apply(this, arguments);
      // provide a simple app model for generic settings if needed
      this.setModel(new JSONModel({}), "app");
    }
  });
});
