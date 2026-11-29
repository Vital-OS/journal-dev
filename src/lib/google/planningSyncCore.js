// Dependency-injected sync pass; Firestore persists identities/checkpoints before the next side effect.
export async function syncPlanning({ projection, api, store, digest, installation, onTaskCompletion, isActive = () => true }) {
  const check = () => { if (!isActive()) throw new Error("google-account-changed"); };
  const errors = [];
  for (const artifact of projection.artifacts) {
    check();
    try {
      const saved = await store.read(artifact.key);
      const id = await api.ensureFile(artifact, saved);
      check();
      // Persist even an empty file: interrupted initialization resumes in the same document.
      await store.write(artifact.key, { id, type: artifact.type, title: artifact.title });
      const fingerprint = await digest(JSON.stringify(artifact));
      if (saved?.id !== id || saved?.fingerprint !== fingerprint) {
        if (artifact.type === "doc") await api.writeDoc(id, artifact.text);
        else await api.writeSheet(id, artifact.rows);
        check();
        await store.write(artifact.key, { fingerprint, syncedAt: Date.now(), error: "" });
      } else if (saved?.error) await store.write(artifact.key, { error: "" });
    } catch (error) {
      check();
      errors.push(error);
      await store.write(artifact.key, { error: error.message });
    }
  }
  check();
  if (projection.tasks.length) {
    try {
      const listId = await api.ensureTaskList(installation);
      const remote = await api.listMissionTasks(listId);
      for (const task of projection.tasks) {
        check();
        const key = `task-${task.period}-${task.domain}`;
        const saved = await store.read(key);
        const marker = api.taskMarker(task.key);
        const existing = remote.filter(t => !t.deleted && t.notes?.split("\n")[0] === marker).sort((a, b) => a.id.localeCompare(b.id))[0];
        const fingerprint = await digest(JSON.stringify(task));
        // Remote completion can return to Journal only when the local task has not changed.
        if (task.title && saved?.fingerprint === fingerprint && existing && existing.id === saved?.id) {
          if ((existing.status === "completed") !== task.completed) {
            const completed = existing.status === "completed";
            const applied = await onTaskCompletion(task, completed);
            if (applied) await store.write(key, { fingerprint: await digest(JSON.stringify({ ...task, completed })) });
          }
          continue;
        }
        const result = await api.writeTask(listId, task, existing);
        check();
        await store.write(key, { id: result?.id || "", fingerprint, listId });
      }
    } catch (error) { check(); errors.push(error); }
  }
  return errors;
}
