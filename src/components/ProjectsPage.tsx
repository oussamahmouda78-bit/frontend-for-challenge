import React, { useEffect, useState } from "react";

const API_BASE_URL = "http://localhost:3000";

type Project = {
  _id: string;
  name: string;
  description?: string;
  ownerId?: string;
  createdAt?: string;
};








export default function ProjectsPage() {


  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [error, setError] = useState<string | null>(null);









  useEffect(() => {
    const token = localStorage.getItem("token");
   if (!token) {
      window.location.href = "/login";
      return;
    }








    async function fetchProjects() {


      try {
        const res = await fetch(`${API_BASE_URL}/projects`, {
       headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
         const data = await res.json().catch(() => ({}));
          throw new Error(data.message || "Failed to load projects");
        }

        const data = await res.json();
        setProjects(data);
 } catch (err: any) {
        setError(err.message || "Something went wrong");

} finally {
        setLoadingProjects(false);
      }
    }

    fetchProjects();
  }, []);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }



    try {
      const res = await fetch(`${API_BASE_URL}/projects`, {
        method: "POST",
        headers: {
       "Content-Type": "application/json",
       Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, description }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Failed to create project");
      }

      const newProject = await res.json();
     setProjects((prev) => [newProject, ...prev]);
    setName("");
      setDescription("");
  } catch (err: any) {
      setError(err.message || "Something went wrong");
   } finally {
      setLoading(false);
   }
  }

  function startEdit(p: Project) {
 setEditingId(p._id);
  setEditName(p.name);
  setEditDescription(p.description || "");
  setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditDescription("");
  }

  async function saveEdit(id: string) {
    const token = localStorage.getItem("token");


    if (!token) return;


    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/projects/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify({
          name: editName,
          description: editDescription,
        }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "Failed to update project");
      }


      const updated: Project = await res.json();
      setProjects((prev) => prev.map((p) => (p._id === id ? updated : p)));
      cancelEdit();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    }
  }



  async function deleteProject(id: string) {
    const token = localStorage.getItem("token");
    if (!token) return;

    if (!confirm("Delete this project? This action cannot be undone.")) return;

    setError(null);



    try {
      const res = await fetch(`${API_BASE_URL}/projects/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "Failed to delete project");
      }


      setProjects((prev) => prev.filter((p) => p._id !== id));
      if (editingId === id) cancelEdit();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    }
  }
  


  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }




// l structure 



  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between py-3 px-4">
          <h1 className="text-lg font-semibold text-slate-100 cursor-pointer hover:text-blue-500">Jira Clone By Oussama </h1>
          <button
            onClick={handleLogout}
            className="text-xs md:text-sm px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 md:p-6 shadow-lg shadow-slate-950/40">

          <h2 className="text-xl font-semibold mb-4">Create Project</h2>

          <form onSubmit={handleCreateProject} className="space-y-4">




            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="New project name"
                required
              />
            </div>





            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Short description (optional)"
                rows={3}
              />
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-lg px-3 py-2">
                {error}
              </p>
            )}


            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {loading ? "Creating..." : "Create Project"}
            </button>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-100">Your Projects</h2>



          {loadingProjects ? (
            <p className="text-sm text-slate-400">Loading projects...</p>
          ) : projects.length === 0 ? (
            <p className="text-sm text-slate-400">No projects yet. Create your first project above 👆</p>
          ) : (
            <ul className="space-y-3">
              {projects.map((project) => (
                <li key={project._id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <a
                      href={`/projects/${project._id}`}
                      className="block flex-1 hover:opacity-95"



                    >
                   <h3 className="text-base font-semibold text-slate-50">{project.name}</h3>


                      {project.description && (
                        <p className="text-sm text-slate-300 mt-1">{project.description}</p>


                      )}
                      {project.createdAt && (
                        <p className="text-xs text-slate-500 mt-2">
                          Created at: {new Date(project.createdAt).toLocaleString()}


                        </p>
                      )}
                    </a>

                    <div className="flex flex-col gap-2">

                      <button

                        onClick={() => startEdit(project)}
                        className="text-[11px] px-3 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>


                      <button
                        onClick={() => deleteProject(project._id)}
                        className="text-[11px] px-3 py-1 rounded bg-red-600 text-white hover:bg-red-500 cursor-pointer"
                      >
                        Delete
                      </button>


                    </div>
                  </div>

                  {editingId === project._id && (
                    <div className="mt-4 border-t border-slate-800 pt-4 space-y-3">
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Name</label>
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                        />
                      </div>



                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Description</label>
                        <textarea
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                          rows={3}
                        />
                      </div>





                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(project._id)}
                          className="text-sm px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-500"
                        >
                          Save
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="text-sm px-4 py-2 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
