"""Rebuild the data tables in /Game/Data from Data/*.csv. Safe to run again after any CSV edit.

In the editor's Python console: import volya_import; volya_import.run()
"""
import os
import unreal

TABLES = {
    "Places": "Place",
    "Spawns": "Spawn",
    "Splines": "SplinePoint",
    "Weapons": "Weapon",
    "Stances": "Stance",
    "EnemyAttacks": "EnemyAttack",
    "Duels": "Duel",
    "DuelMoves": "DuelMove",
    "Movement": "Movement",
    "LoreTopics": "LoreTopic"
}
DEST = "/Game/Data"


def run():
    src = os.path.join(unreal.SystemLibrary.get_project_directory(), "Data")
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    failed = []
    for name, row in TABLES.items():
        path = f"{DEST}/DT_{name}"
        if unreal.EditorAssetLibrary.does_asset_exist(path):
            table = unreal.EditorAssetLibrary.load_asset(path)
        else:
            factory = unreal.DataTableFactory()
            factory.set_editor_property("struct", unreal.load_object(None, f"/Script/Volya.Volya{row}Row"))
            table = tools.create_asset(f"DT_{name}", DEST, unreal.DataTable, factory)
        ok = table and unreal.DataTableFunctionLibrary.fill_data_table_from_csv_file(table, os.path.join(src, f"{name}.csv"))
        if ok:
            unreal.EditorAssetLibrary.save_loaded_asset(table)
        else:
            failed.append(name)
    if failed:
        raise RuntimeError("Tables not imported: " + ", ".join(failed))
    unreal.log(f"VOLYA: {len(TABLES)} tables imported")
