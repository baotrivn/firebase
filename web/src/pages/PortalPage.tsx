import type {
  AssetAttachmentLink,
  AssetRecord,
  AssetTreeNode,
  MaintenanceLogEntry,
} from "@baotrivn/domain";
import {
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FolderTree,
  Globe,
  LogOut,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { setAppLanguage } from "../i18n";
import { api } from "../lib/api";

function TreeItem({
  node,
  depth,
  selectedId,
  onSelect,
}: {
  node: AssetTreeNode;
  depth: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;
  const isSelected = node.asset.frontmatter.id === selectedId;

  return (
    <div>
      <div
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={`flex items-center gap-1.5 py-1.5 pr-2 rounded-lg text-sm cursor-pointer transition ${
          isSelected
            ? "bg-emerald-50 text-emerald-900 font-medium"
            : "text-slate-700 hover:bg-slate-100"
        }`}
        onClick={() => onSelect(node.asset.frontmatter.id)}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="w-4 h-4 flex items-center justify-center text-slate-400 hover:text-slate-700"
          aria-label="Toggle children"
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
          )}
        </button>
        <span className="truncate">{node.asset.frontmatter.name}</span>
      </div>

      {hasChildren && expanded && (
        <div>
          {node.children.map((child) => (
            <TreeItem
              key={child.asset.frontmatter.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function PortalPage() {
  const { t, i18n } = useTranslation();
  const { profile, signOut } = useAuth();
  const currentLang = i18n.language === "vi" ? "vi" : "en";

  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [tree, setTree] = useState<AssetTreeNode[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<AssetRecord | null>(null);
  const [maintenance, setMaintenance] = useState<MaintenanceLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newParentId, setNewParentId] = useState("");
  const [newCategory, setNewCategory] = useState("general");
  const [submitting, setSubmitting] = useState(false);

  const [docTitle, setDocTitle] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [docType, setDocType] = useState<AssetAttachmentLink["type"]>("invoice");

  const canEdit = profile?.role === "admin" || profile?.role === "editor";

  const loadAssets = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listAssets();
      setAssets(data.assets);
      setTree(data.tree);
      if (!selectedId && data.assets.length > 0) {
        setSelectedId(data.assets[0].frontmatter.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAssets();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setSelectedAsset(null);
      setMaintenance([]);
      return;
    }
    let cancelled = false;
    api
      .getAsset(selectedId)
      .then((res) => {
        if (!cancelled) {
          setSelectedAsset(res.asset);
          setMaintenance(res.maintenance);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : t("common.error"));
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, t]);

  const handleSeed = async () => {
    setSubmitting(true);
    try {
      await api.seedVault();
      await loadAssets();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.createAsset({
        name: newName.trim(),
        parent_id: newParentId || null,
        category: newCategory,
      });
      setShowCreate(false);
      setNewName("");
      setNewParentId("");
      await loadAssets();
      setSelectedId(res.asset.frontmatter.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset || !docTitle.trim() || !docUrl.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.addAttachmentLink(selectedAsset.frontmatter.id, {
        title: docTitle.trim(),
        url: docUrl.trim(),
        type: docType,
        date: new Date().toISOString().slice(0, 10),
      });
      setSelectedAsset(res.asset);
      setDocTitle("");
      setDocUrl("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/app" className="flex items-center gap-2 font-semibold text-slate-900">
            <FolderTree className="w-5 h-5 text-emerald-600" />
            <span>{t("brand.name")}</span>
          </Link>
          {profile?.role === "admin" && (
            <Link
              to="/app/admin/users"
              className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
            >
              <Users className="w-4 h-4" />
              {t("nav.users")}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void api.downloadVaultZip()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t("nav.exportZip")}
          </button>

          <button
            type="button"
            onClick={() => setAppLanguage(currentLang === "en" ? "vi" : "en")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {currentLang.toUpperCase()}
          </button>

          {profile && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              {profile.email} · <strong>{t(`roles.${profile.role}`)}</strong>
            </span>
          )}

          <button
            type="button"
            onClick={() => void signOut()}
            title={t("nav.signOut")}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        <aside className="w-full md:w-72 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t("portal.assetTree")}
            </h2>
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t("portal.newAsset")}
              </button>
            )}
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">{t("common.loading")}</p>
          ) : tree.length === 0 ? (
            <div className="text-sm text-slate-500 space-y-3">
              <p>{t("portal.emptyVault")}</p>
              {canEdit && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSeed()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {t("portal.seedSample")}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-0.5 overflow-y-auto">
              {tree.map((node) => (
                <TreeItem
                  key={node.asset.frontmatter.id}
                  node={node}
                  depth={0}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />
              ))}
            </div>
          )}
        </aside>

        <main className="flex-1 p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {!selectedAsset ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-500">
              {t("portal.selectPrompt")}
            </div>
          ) : (
            <div className="max-w-4xl space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <code className="px-1.5 py-0.5 bg-slate-200/70 rounded">
                    {selectedAsset.frontmatter.id}
                  </code>
                  <span>·</span>
                  <span>{selectedAsset.vaultPath}</span>
                </div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {selectedAsset.frontmatter.name}
                </h1>
              </div>

              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 mb-4">{t("portal.details")}</h2>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  {(
                    [
                      ["category", selectedAsset.frontmatter.category],
                      ["status", selectedAsset.frontmatter.status],
                      ["manufacturer", selectedAsset.frontmatter.manufacturer],
                      ["model", selectedAsset.frontmatter.model],
                      ["serialNumber", selectedAsset.frontmatter.serial_number],
                      ["purchaseDate", selectedAsset.frontmatter.purchase_date],
                      [
                        "purchasePrice",
                        selectedAsset.frontmatter.purchase_price !== undefined
                          ? `${selectedAsset.frontmatter.purchase_price} ${selectedAsset.frontmatter.currency || ""}`.trim()
                          : undefined,
                      ],
                      ["warrantyUntil", selectedAsset.frontmatter.warranty_until],
                      ["lastMaintenance", selectedAsset.frontmatter.last_maintenance],
                      ["nextMaintenance", selectedAsset.frontmatter.next_maintenance],
                      ["locationNote", selectedAsset.frontmatter.location_note],
                    ] as const
                  )
                    .filter(([, val]) => val !== undefined && val !== "")
                    .map(([key, val]) => (
                      <div key={key}>
                        <dt className="text-xs text-slate-500">{t(`portal.fields.${key}`)}</dt>
                        <dd className="font-medium text-slate-900 mt-0.5">{String(val)}</dd>
                      </div>
                    ))}
                </dl>
              </section>

              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 mb-3">{t("portal.notes")}</h2>
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {selectedAsset.body}
                </pre>
              </section>

              <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">{t("portal.documents")}</h2>
                {!selectedAsset.frontmatter.attachments ||
                selectedAsset.frontmatter.attachments.length === 0 ? (
                  <p className="text-sm text-slate-500">{t("portal.noDocuments")}</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {selectedAsset.frontmatter.attachments.map((docItem, idx) => (
                      <li key={`${docItem.url}-${idx}`} className="flex items-center gap-2">
                        <a
                          href={docItem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline font-medium"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {docItem.title}
                        </a>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 capitalize">
                          {docItem.type}
                        </span>
                        {docItem.date && (
                          <span className="text-xs text-slate-400">{docItem.date}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {canEdit && (
                  <form
                    onSubmit={handleAddDocument}
                    className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder={t("portal.docTitlePlaceholder")}
                      className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="url"
                      required
                      value={docUrl}
                      onChange={(e) => setDocUrl(e.target.value)}
                      placeholder={t("portal.docUrlPlaceholder")}
                      className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                    />
                    <select
                      value={docType}
                      onChange={(e) =>
                        setDocType(e.target.value as AssetAttachmentLink["type"])
                      }
                      className="px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="invoice">invoice</option>
                      <option value="manual">manual</option>
                      <option value="photo">photo</option>
                      <option value="other">other</option>
                    </select>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      {t("portal.addDocument")}
                    </button>
                  </form>
                )}
              </section>

              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 mb-3">
                  {t("portal.maintenanceHistory")}
                </h2>
                {maintenance.length === 0 ? (
                  <p className="text-sm text-slate-500">{t("portal.noMaintenance")}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2 pr-4">Type</th>
                          <th className="py-2 pr-4">Summary</th>
                          <th className="py-2">Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {maintenance.map((m) => (
                          <tr key={m.entry_id}>
                            <td className="py-2.5 pr-4 whitespace-nowrap">{m.date}</td>
                            <td className="py-2.5 pr-4 capitalize">{m.type}</td>
                            <td className="py-2.5 pr-4">{m.summary}</td>
                            <td className="py-2.5 whitespace-nowrap">
                              {m.cost !== undefined ? `${m.cost} ${m.currency || ""}`.trim() : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-lg space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {t("portal.createModal.title")}
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("portal.createModal.nameLabel")}
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t("portal.createModal.namePlaceholder")}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("portal.createModal.parentLabel")}
              </label>
              <select
                value={newParentId}
                onChange={(e) => setNewParentId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">{t("portal.fields.rootLevel")}</option>
                {assets.map((a) => (
                  <option key={a.frontmatter.id} value={a.frontmatter.id}>
                    {a.frontmatter.name} ({a.frontmatter.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t("portal.createModal.categoryLabel")}
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="general">general</option>
                <option value="property">property</option>
                <option value="room">room</option>
                <option value="appliance">appliance</option>
                <option value="it_hardware">it_hardware</option>
                <option value="vehicle">vehicle</option>
                <option value="infrastructure">infrastructure</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t("portal.createModal.cancel")}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {t("portal.createModal.submit")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
