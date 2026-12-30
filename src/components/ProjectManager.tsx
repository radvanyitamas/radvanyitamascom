import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { PROJECT_STATUSES, type PortfolioProject, type ProjectStatus } from "../lib/projects";

const IMAGE_BUCKET = "project-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) return String((error as { message: unknown }).message);
  try { return JSON.stringify(error); } catch { return String(error); }
}

function getImagePath(imageUrl: string | null) {
  if (!imageUrl) return null;

  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  const pathStart = imageUrl.indexOf(marker);
  if (pathStart < 0) return null;

  try {
    return decodeURIComponent(imageUrl.slice(pathStart + marker.length));
  } catch (error) {
    if (error instanceof URIError) return null;
    throw error;
  }
}

export default function ProjectManager() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Web App");
  const [status, setStatus] = useState<ProjectStatus>("in_progress");
  const [isVisible, setIsVisible] = useState(true);
  const [techStack, setTechStack] = useState("");
  const [liveLink, setLiveLink] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    void fetchProjects();
  }, []);

  async function fetchProjects() {
    setLoading(true);
    setLoadError("");

    try {
      const { data, error } = await supabase
        .from("projects")
        .select("id, created_at, title, description, category, tech_stack, live_link, image_url, status, is_visible")
        .order("created_at", { ascending: true });

      if (error) throw error;

      setProjects((data ?? []) as PortfolioProject[]);
    } catch (error) {
      setLoadError(`A projektek betöltése nem sikerült: ${getErrorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setCategory("Web App");
    setStatus("in_progress");
    setIsVisible(true);
    setTechStack("");
    setLiveLink("");
    setImageFile(null);
    setErrorMessage("");
    setSuccessMessage("");
    const fileInput = document.querySelector<HTMLInputElement>("#project-image");
    if (fileInput) fileInput.value = "";
  }

  function startEditing(project: PortfolioProject) {
    setEditingId(project.id);
    setTitle(project.title);
    setDescription(project.description ?? "");
    setCategory(project.category ?? "Web App");
    setStatus(project.status);
    setIsVisible(project.is_visible);
    setTechStack(project.tech_stack?.join(", ") ?? "");
    setLiveLink(project.live_link ?? "");
    setImageFile(null);
    setErrorMessage("");
    setSuccessMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    let uploadedPath: string | null = null;
    let completionMessage = "";
    let nextImageUrl =
      projects.find((project) => project.id === editingId)?.image_url ?? "";

    try {
      if (imageFile) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(imageFile.type)) {
          throw new Error("Csak JPG, PNG vagy WebP formátumú kép tölthető fel.");
        }
        if (imageFile.size > MAX_IMAGE_SIZE) {
          throw new Error("A kép mérete legfeljebb 5 MB lehet.");
        }

        const extension = imageFile.type === "image/jpeg" ? "jpg" : imageFile.type.split("/")[1];
        uploadedPath = `${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from(IMAGE_BUCKET)
          .upload(uploadedPath, imageFile, {
            contentType: imageFile.type,
            upsert: false,
          });
        if (uploadError) throw uploadError;

        nextImageUrl = supabase.storage
          .from(IMAGE_BUCKET)
          .getPublicUrl(uploadedPath).data.publicUrl;
      }

      const projectData = {
        title: title.trim(),
        description: description.trim(),
        category,
        status,
        is_visible: isVisible,
        live_link: liveLink.trim() || null,
        tech_stack: techStack.split(",").map((item) => item.trim()).filter(Boolean),
        image_url: nextImageUrl || null,
      };

      const result = editingId
        ? await supabase
            .from("projects")
            .update(projectData)
            .eq("id", editingId)
            .select("id")
            .single()
        : await supabase.from("projects").insert(projectData).select("id").single();

      if (result.error) throw result.error;

      const previousImageUrl = projects.find((project) => project.id === editingId)?.image_url;
      if (imageFile && previousImageUrl) {
        const previousPath = getImagePath(previousImageUrl);
        if (previousPath) {
          const { error: removeError } = await supabase.storage
            .from(IMAGE_BUCKET)
            .remove([previousPath]);
          if (removeError) {
            completionMessage = `A projekt mentve lett, de a régi kép törlése nem sikerült: ${removeError.message}`;
          }
        }
      }

      if (!completionMessage) completionMessage = editingId ? "A projekt módosításai elmentve." : "A projekt hozzáadva.";
      resetForm();
      setSuccessMessage(completionMessage);
      await fetchProjects();
    } catch (error) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from(IMAGE_BUCKET)
          .remove([uploadedPath]);
        if (cleanupError) {
          setErrorMessage(
            `${getErrorMessage(error)} A feltöltött kép takarítása is sikertelen: ${cleanupError.message}`,
          );
        } else {
          setErrorMessage(getErrorMessage(error));
        }
      } else {
        setErrorMessage(getErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project: PortfolioProject) {
    if (!window.confirm(`Biztosan törlöd a(z) „${project.title}” projektet?`)) return;

    setErrorMessage("");
    setSuccessMessage("");

    try {
      const { error } = await supabase
        .from("projects")
        .delete()
        .eq("id", project.id)
        .select("id")
        .single();
      if (error) throw error;

      let cleanupMessage = "";
      const imagePath = getImagePath(project.image_url);
      if (imagePath) {
        const { error: removeError } = await supabase.storage
          .from(IMAGE_BUCKET)
          .remove([imagePath]);
        if (removeError) {
          cleanupMessage = `A projekt törlődött, de a kép törlése nem sikerült: ${removeError.message}`;
        }
      }

      await fetchProjects();
      if (cleanupMessage) setErrorMessage(cleanupMessage);
      else setSuccessMessage("A projekt törölve.");
    } catch (error) {
      setErrorMessage(`A projekt törlése nem sikerült: ${getErrorMessage(error)}`);
    }
  }

  return (
    <section className="project-manager" aria-labelledby="project-manager-title">
      <div className="project-manager-heading">
        <div>
          <p className="eyebrow">TARTALOMKEZELÉS</p>
          <h2 id="project-manager-title">Projektek</h2>
        </div>
        <button className="project-refresh" type="button" onClick={() => void fetchProjects()} disabled={loading}>
          {loading ? "Frissítés…" : "Lista frissítése"}
        </button>
      </div>

      <form className="project-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Projekt szerkesztése" : "Új projekt"}</h3>
        <div className="project-form-grid">
          <label>
            <span>Projekt neve</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={120} />
          </label>
          <label>
            <span>Kategória</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="Web App">Web App</option>
              <option value="Mobil App">Mobil App</option>
              <option value="Egyedi Rendszer">Egyedi rendszer</option>
            </select>
          </label>
          <label>
            <span>Projekt állapota</span>
            <select value={status} onChange={(event) => setStatus(event.target.value as ProjectStatus)}>
              {PROJECT_STATUSES.map((projectStatus) => (
                <option key={projectStatus.value} value={projectStatus.value}>{projectStatus.label}</option>
              ))}
            </select>
          </label>
          <label className="project-visibility-field">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(event) => setIsVisible(event.target.checked)}
            />
            <span>Jelenjen meg a főoldalon</span>
          </label>
          <label className="project-form-wide">
            <span>Leírás</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} required maxLength={2000} rows={4} />
          </label>
          <label>
            <span>Technológiák (vesszővel elválasztva)</span>
            <input value={techStack} onChange={(event) => setTechStack(event.target.value)} placeholder="Astro, React, TypeScript" />
          </label>
          <label>
            <span>Élő oldal linkje</span>
            <input type="url" value={liveLink} onChange={(event) => setLiveLink(event.target.value)} placeholder="https://" />
          </label>
          <label className="project-form-wide">
            <span>Előnézeti kép (JPG, PNG, WebP · max. 5 MB)</span>
            <input
              id="project-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
            />
          </label>
        </div>
        <div className="project-form-actions">
          <button className="button button-primary" type="submit" disabled={saving}>
            {saving ? "Mentés…" : editingId ? "Módosítások mentése" : "Projekt hozzáadása"}
          </button>
          {editingId && (
            <button className="project-secondary-button" type="button" onClick={resetForm} disabled={saving}>
              Mégse
            </button>
          )}
        </div>
      </form>

      {errorMessage && <p className="project-feedback project-feedback-error" role="alert">{errorMessage}</p>}
      {successMessage && <p className="project-feedback project-feedback-success" role="status">{successMessage}</p>}

      <div className="project-list-heading">
        <h3>Mentett projektek <span>({projects.length})</span></h3>
      </div>
      {loading ? (
        <p className="project-list-state">Projektek betöltése…</p>
      ) : loadError ? (
        <p className="project-list-state" role="alert">{loadError}</p>
      ) : projects.length === 0 ? (
        <p className="project-list-state">Még nincs projekt a Supabase projects táblájában.</p>
      ) : (
        <div className="project-list">
          {projects.map((project) => (
            <article className="project-row" key={project.id}>
              {project.image_url ? (
                <img className="project-row-image" src={project.image_url} alt="" />
              ) : (
                <div className="project-row-image project-row-image-empty" aria-hidden="true">RT.</div>
              )}
              <div className="project-row-details">
                <h4>{project.title}</h4>
                <p>
                  {project.category} · {PROJECT_STATUSES.find((item) => item.value === project.status)?.label ?? project.status}
                  {project.is_visible ? " · Főoldalon látható" : " · Rejtett"}
                </p>
              </div>
              <div className="project-row-actions">
                <button type="button" onClick={() => startEditing(project)}>Szerkesztés</button>
                <button type="button" className="project-delete" onClick={() => void handleDelete(project)}>Törlés</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
