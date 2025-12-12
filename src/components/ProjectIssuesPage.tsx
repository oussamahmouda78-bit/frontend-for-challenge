import React, { useEffect, useMemo, useState } from "react";
const API_BASE_URL = "http://localhost:3000";



type Project = {
  _id: string;
  name: string;
  description?: string;
};

type IssueStatus = "todo" | "in_progress" | "done";
type IssuePriority = "low" | "medium" | "high";

type Issue = {
  _id: string;
  title: string;
  description?: string;
  status: IssueStatus;
  priority: IssuePriority;
  projectId: string;
  createdAt?: string;
};

type ActivityItem = {
  _id: string;
  message: string;
  action: string;
  createdAt: string;
  entityId?: string;
};

type Props = {
  projectId: string;
};

export default function ProjectIssuesPage({ projectId }: Props) {


  const [project, setProject] = useState<Project | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<IssuePriority>("medium");
  const [status, setStatus] = useState<IssueStatus>("todo");

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);


  const [editingIssueId, setEditingIssueId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPriority, setEditPriority] = useState<IssuePriority>("medium");
  const [editStatus, setEditStatus] = useState<IssueStatus>("todo");

  const stats = useMemo(() => {
    const total = issues.length;
    const todo = issues.filter((i) => i.status === "todo").length;
    const inProgress = issues.filter((i) => i.status === "in_progress").length;
    const done = issues.filter((i) => i.status === "done").length;
    const high = issues.filter((i) => i.priority === "high").length;
    return { total, todo, inProgress, done, high };
  }, [issues]);

  async function refreshActivity(token: string) {
    const res = await fetch(`${API_BASE_URL}/activity?projectId=${projectId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const data: ActivityItem[] = await res.json();
    setActivity(data);
  }

  async function refreshIssues(token: string) {
    const res = await fetch(`${API_BASE_URL}/issues?projectId=${projectId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const data: Issue[] = await res.json();
    setIssues(data);
  }

  useEffect(() => {
  async function fetchData() {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setError(null);

      const projectsRes = await fetch(`${API_BASE_URL}/projects`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const projectsData: Project[] = await projectsRes.json();
      const current = projectsData.find((p) => p._id === projectId) || null;
      setProject(current);

      await refreshIssues(token);
      await refreshActivity(token);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoadingData(false);
    }
  }

  fetchData();
}, [projectId]);



  async function handleCreateIssue(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/issues`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          priority,
          status,
          projectId,
        }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "Failed to create issue");
      }

      const newIssue: Issue = await res.json();
      setIssues((prev) => [newIssue, ...prev]);

      setTitle("");
      setDescription("");
      setPriority("medium");
      setStatus("todo");

      await refreshActivity(token);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function updateIssueStatus(id: string, newStatus: IssueStatus) {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE_URL}/issues/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) return;

      const updated: Issue = await res.json();
      setIssues((prev) => prev.map((i) => (i._id === id ? updated : i)));
      await refreshActivity(token);
    } catch {
      // ignore
    }
  }

  function startIssueEdit(issue: Issue) {
    setEditingIssueId(issue._id);
    setEditTitle(issue.title);
    setEditDesc(issue.description || "");
    setEditPriority(issue.priority);
    setEditStatus(issue.status);
    setError(null);
  }

  function cancelIssueEdit() {
    setEditingIssueId(null);
  }

  async function saveIssueEdit(id: string) {
    const token = localStorage.getItem("token");
    if (!token) return;

    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/issues/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editTitle,
          description: editDesc,
          priority: editPriority,
          status: editStatus,
        }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "Failed to update issue");
      }

      const updated: Issue = await res.json();
      setIssues((prev) => prev.map((i) => (i._id === id ? updated : i)));
      cancelIssueEdit();
      await refreshActivity(token);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    }
  }

  async function deleteIssue(id: string) {
    const token = localStorage.getItem("token");
    if (!token) return;

    if (!confirm("Delete this issue? This action cannot be undone.")) return;

    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/issues/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "Failed to delete issue");
      }

      setIssues((prev) => prev.filter((i) => i._id !== id));
      if (editingIssueId === id) cancelIssueEdit();

      await refreshActivity(token);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between py-3 px-4">
          <div>
            <a
              href="/projects"
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              ← Back to projects
            </a>
            <h1 className="text-lg font-semibold text-slate-100">
              {project?.name || "Project"}
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-xs text-slate-400">Total</p>
            <p className="text-xl font-semibold">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-xs text-slate-400">Todo</p>
            <p className="text-xl font-semibold">{stats.todo}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-xs text-slate-400">In progress</p>
            <p className="text-xl font-semibold">{stats.inProgress}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-xs text-slate-400">Done</p>
            <p className="text-xl font-semibold">{stats.done}</p>
            <p className="text-[10px] text-amber-300 mt-1">
              High priority: {stats.high}
            </p>
          </div>
        </section>

        {/* Create Issue */}
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 md:p-6 shadow-lg shadow-slate-950/40">
          <h2 className="text-xl font-semibold mb-4">Create Issue</h2>

          <form onSubmit={handleCreateIssue} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">
                Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as IssuePriority)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-200 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as IssueStatus)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                >
                  <option value="todo">Todo</option>
                  <option value="in_progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 px-4 py-2.5 text-sm font-semibold text-white"
            >
              {loading ? "Creating..." : "Create Issue"}
            </button>
          </form>
        </section>

        {/* Issues */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-100">Issues</h2>

          {loadingData ? (
            <p className="text-sm text-slate-400">Loading...</p>
          ) : issues.length === 0 ? (
            <p className="text-sm text-slate-400">No issues yet.</p>
          ) : (
            <ul className="space-y-3">
              {issues.map((issue) => (
                <li
                  key={issue._id}
                  className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-50 truncate">
                        {issue.title}
                      </h3>
                      {issue.description && editingIssueId !== issue._id && (
                        <p className="text-xs text-slate-300 mt-1">
                          {issue.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-1 rounded-full bg-slate-800 text-slate-200 uppercase">
                        {issue.priority}
                      </span>

                      <button
                        onClick={() => startIssueEdit(issue)}
                        className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteIssue(issue._id)}
                        className="text-[10px] px-2 py-1 rounded bg-red-600 text-white hover:bg-red-500"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {editingIssueId === issue._id && (
                    <div className="mt-2 space-y-2 border-t border-slate-800 pt-3">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                      />
                      <textarea
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                        rows={3}
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={editPriority}
                          onChange={(e) =>
                            setEditPriority(e.target.value as IssuePriority)
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>

                        <select
                          value={editStatus}
                          onChange={(e) =>
                            setEditStatus(e.target.value as IssueStatus)
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50"
                        >
                          <option value="todo">Todo</option>
                          <option value="in_progress">In progress</option>
                          <option value="done">Done</option>
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => saveIssueEdit(issue._id)}
                          className="text-sm px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-500"
                        >
                          Save
                        </button>
                        <button
                          onClick={cancelIssueEdit}
                          className="text-sm px-4 py-2 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">
                      {issue.status.replace("_", " ")}
                    </span>

                    <div className="flex gap-1">
                      {issue.status !== "todo" && (
                        <button
                          onClick={() => updateIssueStatus(issue._id, "todo")}
                          className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                        >
                          Todo
                        </button>
                      )}
                      {issue.status !== "in_progress" && (
                        <button
                          onClick={() =>
                            updateIssueStatus(issue._id, "in_progress")
                          }
                          className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                        >
                          In progress
                        </button>
                      )}
                      {issue.status !== "done" && (
                        <button
                          onClick={() => updateIssueStatus(issue._id, "done")}
                          className="text-[10px] px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                        >
                          Done
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Activity Feed */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-100">Activity</h2>

          {activity.length === 0 ? (
            <p className="text-sm text-slate-400">No activity yet.</p>
          ) : (
            <ul className="space-y-2">
              {activity.map((a) => (
                <li
                  key={a._id}
                  className="text-sm text-slate-200 border border-slate-800 bg-slate-900/70 rounded-lg px-3 py-2"
                >
                  <div className="flex justify-between gap-3">
                    <span>{a.message}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(a.createdAt).toLocaleString()}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
