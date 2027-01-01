import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  FolderKanban,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProject, deleteProject, listProjects } from "@/lib/api";
import { notify } from "@/lib/notify";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

type ViewMode = "grid" | "list" | "table";

const VIEW_STORAGE_KEY = "brain_projects_view";

const VIEW_OPTIONS: readonly { mode: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { mode: "grid", label: "Grid view", icon: LayoutGrid },
  { mode: "list", label: "List view", icon: List },
  { mode: "table", label: "Table view", icon: Table2 },
] as const;

function readInitialView(): ViewMode {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY);
    if (saved === "grid" || saved === "list" || saved === "table") return saved;
  } catch {
    // Ignore storage errors
  }
  return "grid";
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(readInitialView);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, viewMode);
    } catch {
      // Ignore storage errors
    }
  }, [viewMode]);

  const fetchProjects = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const data = await listProjects();
      setProjects(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (!dialogOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !creating) setDialogOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogOpen, creating]);

  function openCreateDialog() {
    setName("");
    setDescription("");
    setDialogOpen(true);
  }

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      notify.error("Enter a project name.");
      return;
    }

    setCreating(true);
    try {
      const created = await createProject({
        name: trimmedName,
        description: description.trim(),
      });
      setProjects((prev) => [created, ...prev]);
      setDialogOpen(false);
      notify.success(`Created "${created.name}"`);
    } catch (err) {
      notify.error(err, "Could not create project.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(project: Project) {
    if (deletingId) return;
    setDeletingId(project.id);
    try {
      await deleteProject(project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      notify.info(`Deleted "${project.name}"`);
    } catch (err) {
      notify.error(err, "Could not delete project.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col">
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-20 text-neutral-500">
          <Loader2 className="size-5 animate-spin" />
        </div>
      ) : loadError ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
          <p className="text-[14px] text-neutral-600 dark:text-neutral-400">
            {loadError}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchProjects()}
            className="cursor-pointer"
          >
            Try again
          </Button>
        </div>
      ) : projects.length === 0 ? (
        /* Animated empty state */
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <div className="relative mb-9 flex size-44 items-center justify-center">
            {/* Soft pulsing radial halo */}
            <div
              className="project-halo pointer-events-none absolute inset-6 rounded-full bg-orange-500/25 blur-2xl dark:bg-orange-500/20"
              aria-hidden="true"
            />

            {/* Outer slowly rotating dashed orbit ring */}
            <div
              className="project-orbit pointer-events-none absolute inset-0 rounded-full border border-dashed border-black/[0.12] dark:border-white/[0.12]"
              aria-hidden="true"
            >
              <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.75)]" />
            </div>

            {/* Inner counter-rotating subtle ring */}
            <div
              className="project-orbit-reverse pointer-events-none absolute inset-6 rounded-full border border-black/[0.08] dark:border-white/[0.08]"
              aria-hidden="true"
            >
              <span className="absolute -bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-red-500/80" />
            </div>

            {/* Floating center emblem with orange background */}
            <div className="project-float relative flex size-16 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-xl shadow-orange-500/30">
              <FolderKanban className="size-7" aria-hidden="true" />
            </div>
          </div>

          <h1 className="text-[24px] leading-tight font-medium tracking-[-0.025em] text-neutral-950 dark:text-white">
            No projects yet
          </h1>
          <p className="mt-2 max-w-[380px] text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            Create your first project to organize servers, workflows, and
            deployments.
          </p>

          <Button
            onClick={openCreateDialog}
            className="mt-7 h-10 cursor-pointer gap-2 rounded-lg bg-neutral-950 px-5 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-neutral-800 active:scale-[0.98] dark:bg-white dark:text-black dark:hover:bg-neutral-100"
          >
            <span className="flex size-5 items-center justify-center rounded bg-orange-500 text-white">
              <Plus className="size-3.5" aria-hidden="true" />
            </span>
            Create project
          </Button>
        </div>
      ) : (
        /* Projects views (grid / list / table) */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className="text-[24px] leading-tight font-medium tracking-[-0.025em] text-neutral-950 dark:text-white">
                Projects
              </h1>
              <span className="inline-flex h-6 items-center rounded-full border border-black/[0.1] bg-black/[0.03] px-2.5 font-mono text-[11px] tabular-nums text-neutral-600 dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-neutral-400">
                {projects.length}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {/* View mode switcher */}
              <div
                role="group"
                aria-label="Projects layout"
                className="inline-flex items-center gap-0.5 rounded-lg border border-black/[0.1] bg-black/[0.03] p-0.5 dark:border-white/[0.1] dark:bg-white/[0.04]"
              >
                {VIEW_OPTIONS.map(({ mode, label, icon: Icon }) => {
                  const active = viewMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      aria-label={label}
                      aria-pressed={active}
                      title={label}
                      className={cn(
                        "flex size-7.5 cursor-pointer items-center justify-center rounded-md transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none dark:focus-visible:ring-white/25",
                        active
                          ? "bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                          : "text-neutral-500 hover:bg-black/[0.05] hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              <Button
                onClick={openCreateDialog}
                className="h-9 cursor-pointer gap-2 rounded-lg bg-neutral-950 px-3.5 text-[13px] font-medium text-white transition-all hover:bg-neutral-800 active:scale-[0.98] dark:bg-white dark:text-black dark:hover:bg-neutral-100"
              >
                <span className="flex size-4.5 items-center justify-center rounded bg-orange-500 text-white">
                  <Plus className="size-3" aria-hidden="true" />
                </span>
                Create project
              </Button>
            </div>
          </div>

          {viewMode === "grid" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <article
                  key={project.id}
                  className="shell-panel-enter group flex flex-col justify-between gap-5 rounded-xl border border-black/[0.08] bg-[#fafafa] p-5 transition-colors hover:border-black/[0.16] dark:border-white/[0.08] dark:bg-white/[0.025] dark:hover:border-white/[0.16]"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                        aria-hidden="true"
                      >
                        <FolderKanban className="size-4" />
                      </span>

                      <button
                        type="button"
                        disabled={deletingId === project.id}
                        onClick={() => void handleDelete(project)}
                        aria-label={`Delete ${project.name}`}
                        className="flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 opacity-70 transition-all hover:bg-red-500/10 hover:text-red-500 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-red-500/30 focus-visible:outline-none disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        {deletingId === project.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="size-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="space-y-1">
                      <h2 className="truncate text-[15px] font-medium text-neutral-950 dark:text-white">
                        {project.name}
                      </h2>
                      <p className="line-clamp-2 min-h-[2.6em] text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                        {project.description || "No description provided."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-black/[0.06] pt-3 text-[11px] dark:border-white/[0.06]">
                    <span className="font-mono tracking-[0.06em] text-emerald-600 uppercase dark:text-emerald-400">
                      {project.status}
                    </span>
                    <span className="font-mono tabular-nums text-neutral-500">
                      {formatDate(project.created_at)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}

          {viewMode === "list" && (
            <div className="flex flex-col gap-2.5">
              {projects.map((project) => (
                <article
                  key={project.id}
                  className="shell-panel-enter group flex items-center justify-between gap-4 rounded-xl border border-black/[0.08] bg-[#fafafa] px-4 py-3.5 transition-colors hover:border-black/[0.16] dark:border-white/[0.08] dark:bg-white/[0.025] dark:hover:border-white/[0.16]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                      aria-hidden="true"
                    >
                      <FolderKanban className="size-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-[14px] font-medium text-neutral-950 dark:text-white">
                        {project.name}
                      </h2>
                      <p className="truncate text-[12px] text-neutral-600 dark:text-neutral-400">
                        {project.description || "No description provided."}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <span className="hidden font-mono text-[11px] tracking-[0.06em] text-emerald-600 uppercase sm:inline dark:text-emerald-400">
                      {project.status}
                    </span>
                    <span className="hidden font-mono text-[11px] tabular-nums text-neutral-500 md:inline">
                      {formatDate(project.created_at)}
                    </span>
                    <button
                      type="button"
                      disabled={deletingId === project.id}
                      onClick={() => void handleDelete(project)}
                      aria-label={`Delete ${project.name}`}
                      className="flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-red-500/10 hover:text-red-500 focus-visible:ring-2 focus-visible:ring-red-500/30 focus-visible:outline-none disabled:opacity-40"
                    >
                      {deletingId === project.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {viewMode === "table" && (
            <div className="shell-panel-enter overflow-x-auto rounded-xl border border-black/[0.08] bg-[#fafafa] dark:border-white/[0.08] dark:bg-white/[0.02]">
              <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-black/[0.08] text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase dark:border-white/[0.08]">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="w-12 px-4 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr
                      key={project.id}
                      className="border-b border-black/[0.05] transition-colors last:border-b-0 hover:bg-black/[0.025] dark:border-white/[0.05] dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex size-7 shrink-0 items-center justify-center rounded-md bg-orange-500 text-white shadow-sm shadow-orange-500/20"
                            aria-hidden="true"
                          >
                            <FolderKanban className="size-3.5" />
                          </span>
                          <span className="max-w-[200px] truncate font-medium text-neutral-950 dark:text-white">
                            {project.name}
                          </span>
                        </div>
                      </td>
                      <td className="max-w-[280px] truncate px-4 py-3 text-neutral-600 dark:text-neutral-400">
                        {project.description || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-[11px] tracking-[0.06em] text-emerald-600 uppercase dark:text-emerald-400">
                          {project.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-neutral-500">
                        {formatDate(project.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={deletingId === project.id}
                          onClick={() => void handleDelete(project)}
                          aria-label={`Delete ${project.name}`}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-red-500/10 hover:text-red-500 focus-visible:ring-2 focus-visible:ring-red-500/30 focus-visible:outline-none disabled:opacity-40"
                        >
                          {deletingId === project.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="size-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create project modal */}
      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-project-title"
        >
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] dark:bg-black/70"
            onClick={() => {
              if (!creating) setDialogOpen(false);
            }}
            aria-hidden="true"
          />
          <div className="shell-panel-enter relative z-10 w-full max-w-md rounded-2xl border border-black/[0.1] bg-white p-6 shadow-2xl shadow-black/20 dark:border-white/[0.12] dark:bg-[#111214] dark:shadow-black/80">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                  aria-hidden="true"
                >
                  <FolderKanban className="size-4" />
                </span>
                <div>
                  <h2
                    id="create-project-title"
                    className="text-[16px] font-medium tracking-[-0.01em] text-neutral-950 dark:text-white"
                  >
                    Create project
                  </h2>
                  <p className="text-[12px] text-neutral-500">
                    Saved directly in your local SQLite database.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={creating}
                onClick={() => setDialogOpen(false)}
                aria-label="Close dialog"
                className="flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-black/[0.06] hover:text-neutral-950 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="project-name"
                  className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200"
                >
                  Project name
                </Label>
                <Input
                  id="project-name"
                  type="text"
                  maxLength={80}
                  placeholder="Core Fleet"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  disabled={creating}
                  className="h-10 border-black/[0.12] bg-[#fafafa] text-neutral-950 placeholder:text-neutral-400 dark:border-white/[0.12] dark:bg-[#080808] dark:text-white dark:placeholder:text-neutral-600"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="project-description"
                  className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200"
                >
                  Description{" "}
                  <span className="font-normal text-neutral-500">(optional)</span>
                </Label>
                <textarea
                  id="project-description"
                  rows={3}
                  maxLength={300}
                  placeholder="Short summary of what lives in this project..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={creating}
                  className="w-full resize-none rounded-lg border border-black/[0.12] bg-[#fafafa] px-3 py-2 text-[14px] text-neutral-950 placeholder:text-neutral-400 transition-colors focus-visible:border-neutral-900 focus-visible:ring-2 focus-visible:ring-black/[0.06] focus-visible:outline-none disabled:opacity-50 dark:border-white/[0.12] dark:bg-[#080808] dark:text-white dark:placeholder:text-neutral-600 dark:focus-visible:border-white/50 dark:focus-visible:ring-white/[0.08]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={creating}
                  onClick={() => setDialogOpen(false)}
                  className="h-9 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={creating}
                  className="h-9 cursor-pointer gap-2 bg-neutral-950 px-4 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-100"
                >
                  {creating ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Creating…
                    </>
                  ) : (
                    "Create project"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
