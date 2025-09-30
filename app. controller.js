sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast"
], function (Controller, JSONModel, MessageToast) {
  "use strict";
  return Controller.extend("project3.controller.Main", {
    POKEAPI_LIST: "https://pokeapi.co/api/v2/pokemon?limit=20",
    POKEAPI_BASE: "https://pokeapi.co/api/v2/pokemon/",
    STORAGE_KEY: "project3.pokemons",

    onInit: function () {
      // attach model
      var oModel = new JSONModel({ pokemons: [] });
      this.getView().setModel(oModel);
      // load from localStorage if present, otherwise fetch initial list
      var s = localStorage.getItem(this.STORAGE_KEY);
      if (s) {
        try {
          var parsed = JSON.parse(s);
          oModel.setProperty("/pokemons", parsed);
          return;
        } catch (e) { /* fallback */ }
      }
      this._loadInitial();
    },

    _saveLocal: function () {
      var a = this.getView().getModel().getProperty("/pokemons") || [];
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(a));
    },

    _loadInitial: async function () {
      try {
        const res = await fetch(this.POKEAPI_LIST);
        if (!res.ok) throw new Error("Failed to load list");
        const data = await res.json();
        const results = data.results || [];
        // fetch details in parallel
        const promises = results.map(r => fetch(r.url).then(resp => resp.json()));
        const details = await Promise.all(promises);
        const a = details.map(d => ({
          id: d.id,
          name: this._capitalize(d.name),
          sprite: (d.sprites && (d.sprites.other?.["official-artwork"]?.front_default || d.sprites.front_default)) || "",
          types: (d.types || []).map(t => t.type.name)
        }));
        this.getView().getModel().setProperty("/pokemons", a);
        this._saveLocal();
      } catch (err) {
        MessageToast.show(err.message || "Error loading Pokémon");
      }
    },

    _capitalize: function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; },

    onCreate: async function () {
      const sName = this.byId("inputName").getValue().trim();
      if (!sName) { MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("enterPokemon")); return; }
      try {
        MessageToast.show("Fetching...");
        const o = await this._fetchPokemon(sName);
        if (!o) return;
        const a = this.getView().getModel().getProperty("/pokemons") || [];
        // optional duplicate check
        const exists = a.find(p => p.name.toLowerCase() === o.name.toLowerCase());
        if (exists) {
          if (!confirm(o.name + " already exists. Add duplicate?")) return;
        }
        a.unshift(o); // add to top
        this.getView().getModel().setProperty("/pokemons", a);
        this._saveLocal();
        this.byId("inputName").setValue("");
        MessageToast.show(o.name + " added");
      } catch (e) { MessageToast.show(e.message || "Create failed"); }
    },

    _fetchPokemon: async function (name) {
      try {
        const res = await fetch(this.POKEAPI_BASE + encodeURIComponent(name.toLowerCase()));
        if (!res.ok) throw new Error("Pokémon not found: " + name);
        const d = await res.json();
        return {
          id: d.id,
          name: this._capitalize(d.name),
          sprite: (d.sprites && (d.sprites.other?.["official-artwork"]?.front_default || d.sprites.front_default)) || "",
          types: (d.types || []).map(t => t.type.name)
        };
      } catch (err) {
        throw err;
      }
    },

    onUpdate: async function (oEvent) {
      const oItem = oEvent.getSource().getParent().getParent(); // button -> HBox -> CustomListItem
      const iIndex = oItem.getParent().indexOfItem(oItem);
      const a = this.getView().getModel().getProperty("/pokemons");
      const old = a[iIndex];
      const sNew = prompt("Enter Pokémon name to replace " + old.name, old.name);
      if (!sNew) return;
      try {
        MessageToast.show("Updating...");
        const updated = await this._fetchPokemon(sNew);
        a[iIndex] = updated;
        this.getView().getModel().setProperty("/pokemons", a);
        this._saveLocal();
        MessageToast.show("Updated to " + updated.name);
      } catch (e) { MessageToast.show(e.message || "Update failed"); }
    },

    onDelete: function (oEvent) {
      const oItem = oEvent.getSource().getParent().getParent();
      const iIndex = oItem.getParent().indexOfItem(oItem);
      const a = this.getView().getModel().getProperty("/pokemons");
      if (confirm("Delete " + a[iIndex].name + " from the list?")) {
        a.splice(iIndex, 1);
        this.getView().getModel().setProperty("/pokemons", a);
        this._saveLocal();
      }
    },

    onRefreshAll: async function () {
      const a = this.getView().getModel().getProperty("/pokemons") || [];
      MessageToast.show("Refreshing all...");
      for (let i = 0; i < a.length; i++) {
        try {
          const updated = await this._fetchPokemon(a[i].name);
          a[i] = updated;
        } catch (e) { /* ignore single failures */ }
      }
      this.getView().getModel().setProperty("/pokemons", a);
      this._saveLocal();
      MessageToast.show("Refreshed");
    }

  });
});
