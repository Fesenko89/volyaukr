#include "Modules/ModuleManager.h"
#include "Internationalization/StringTableRegistry.h"

// Spoken lines and Herodotus stay plain CSV in Content/Strings, so they can be edited and merged as text.
class FVolyaModule : public FDefaultGameModuleImpl
{
	virtual void StartupModule() override
	{
		LOCTABLE_FROMFILE_GAME("VolyaDialogue", "VolyaDialogue", "Strings/ST_Dialogue_uk.csv");
		LOCTABLE_FROMFILE_GAME("VolyaLore", "VolyaLore", "Strings/ST_Lore_uk.csv");
	}
};

IMPLEMENT_PRIMARY_GAME_MODULE(FVolyaModule, Volya, "Volya");
