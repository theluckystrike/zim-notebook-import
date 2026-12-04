import { PluginSettingTab, type SettingDefinitionItem, type Setting } from 'obsidian';
import { sponsorsSettingItems, proNoticeKind, renderProValueCard } from './license/github-obsidian';
import { ZIM_RULES, type ZimRules, type ZimSource } from './core/index';
import { PRO_UI } from './pro';
import type ZimNotebookImportPlugin from './main';
import { helloSettingItems } from './hello/settings';
export interface SavedImport { source: string; destination: string; rules: ZimRules }
export interface ImportSnapshot { source: string; destination: string; pages: ZimSource[] }
export interface ZimNotebookImportSettings { saved: SavedImport | null; snapshot: ImportSnapshot | null }
export const DEFAULT_SETTINGS: ZimNotebookImportSettings = { saved: null, snapshot: null };
export function normalizeSettings(input: unknown): ZimNotebookImportSettings {
	if (!input || typeof input !== 'object' || Array.isArray(input)) return { ...DEFAULT_SETTINGS };
	const s = input as Partial<ZimNotebookImportSettings>;
	const saved = s.saved && typeof s.saved === 'object' && !Array.isArray(s.saved) && typeof s.saved.source === 'string' && typeof s.saved.destination === 'string' ? {
		source: s.saved.source, destination: s.saved.destination,
		rules: { folders: s.saved.rules?.folders === 'flat' ? 'flat' as const : 'tree' as const, names: s.saved.rules?.names === 'hyphens' ? 'hyphens' as const : ZIM_RULES.names },
	} : null;
	const snapshot = s.snapshot && typeof s.snapshot === 'object' && !Array.isArray(s.snapshot) && typeof s.snapshot.source === 'string' && typeof s.snapshot.destination === 'string' && Array.isArray(s.snapshot.pages) && s.snapshot.pages.every((p) => p && typeof p.path === 'string' && typeof p.text === 'string')
		? { source: s.snapshot.source, destination: s.snapshot.destination, pages: s.snapshot.pages.map((p) => ({ path: p.path, text: p.text })) }
		: null;
	return { saved, snapshot };
}
export class ZimNotebookImportSettingTab extends PluginSettingTab {
	constructor(app: ConstructorParameters<typeof PluginSettingTab>[0], readonly importer: ZimNotebookImportPlugin) { super(app, importer); }
	getSettingDefinitions(): SettingDefinitionItem[] {
		// The product rows, then the "More from NoteMods" card (packages/hello).
		return [...this.productSettingDefinitions(), ...helloSettingItems()];
	}

	productSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				name: 'Pro catalog value',
				visible: () => !this.importer.pro || proNoticeKind(this.importer.pro) === 'pitch',
				render: (setting: Setting) => {
					setting.settingEl.empty();
					renderProValueCard(setting.settingEl, {
						pluginId: 'zim-notebook-import',
						surface: 'settings',
						detail: PRO_UI.proSummary,
						proFeatures: [
							'Save source, destination, folder tree, and page-name rules for repeat imports',
							'Keep a source-text snapshot after each import in vault settings',
							'Preview added, changed, and removed Zim pages before running a later import',
						],
					});
				},
			},
			{ name: 'Source files', desc: 'Use the import command to choose a folder of Zim .txt pages in this vault. The source files stay in that folder.' },
			...(this.importer.pro ? sponsorsSettingItems(this.importer.pro, PRO_UI) : []),
		];
	}
}
