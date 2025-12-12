sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageBox",
  "sap/m/MessageToast"
], function (Controller, JSONModel, MessageBox, MessageToast) {
  "use strict";

  return Controller.extend("degrupo.app.controller.Menu", {

    onInit: function () {
      // Modelo para el listado de menús que devuelve /api/menu
      var oModel = new JSONModel([]);
      this.getView().setModel(oModel, "menuModel");

      this._cargarMenu();
    },

    _cargarMenu: function () {
      var oModel = this.getView().getModel("menuModel");
      var sBaseUrl = "http://localhost:3000";
      var that = this;

      jQuery.ajax({
        url: sBaseUrl + "/api/menu?aplicacion=Ventas",
        method: "GET",
        xhrFields: {
          withCredentials: true // envía la cookie "sid" al backend
        },
        success: function (data) {
          // data = [{ IdMenu, NombreMenu, Icono, Orden, ... }]
          oModel.setData(data || []);
        },
        error: function (jqXHR) {
          console.error("Error /api/menu status:", jqXHR.status);
          console.error("Error /api/menu response:", jqXHR.responseText);

          var sMsg = "No se pudo cargar el menú.";
          if (jqXHR.responseJSON && jqXHR.responseJSON.message) {
            sMsg = jqXHR.responseJSON.message;
          }

          MessageBox.error(sMsg + " Vuelva a iniciar sesión.");
        }
      });
    },

    onMenuPress: function (oEvent) {
      var oItem = oEvent.getParameter("listItem");
      if (!oItem) {
        return;
      }

      var oCtx = oItem.getBindingContext("menuModel");
      if (!oCtx) {
        return;
      }

      var oMenu = oCtx.getObject(); // { IdMenu, NombreMenu, Icono, ... }
      var sNombreMenu = oMenu.NombreMenu;

      var oRouter = this.getOwnerComponent().getRouter();

      // 👉 Aquí decides a qué vista va cada menú
      if (sNombreMenu === "Clientes") {
        // Navega a la vista Clientes (donde ya tienes CRUD + permisos funcionando)
        oRouter.navTo("Clientes");
      } else {
        MessageToast.show(
          "El módulo '" + sNombreMenu + "' aún no está implementado en el frontend."
        );
      }
    }

  });
});
