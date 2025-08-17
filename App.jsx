import React, { useEffect, useMemo, useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { v4 as uuidv4 } from "uuid";

const styles = {
  app: { fontFamily: "Inter, system-ui, Arial, sans-serif", background: "#0f172a", minHeight: "100vh", color: "#e2e8f0", padding: "24px" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  title: { fontSize: 28, margin: 0 },
  sub: { opacity: 0.8, fontSize: 13 },
  board: { display: "grid", gridTemplateColumns: "repeat(3, minmax(260px, 1fr))", gap: 16, alignItems: "start" },
  column: { background: "#111828", border: "1px solid #334155", borderRadius: 14, padding: 12, minHeight: 200 },
  columnHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  columnTitle: { fontSize: 14, fontWeight: 700, letterSpacing: 0.3 },
  task: { background: "#0b1220", border: "1px solid #28354a", borderRadius: 12, padding: 12, marginBottom: 10 },
  small: { fontSize: 12, opacity: 0.8 },
  row: { display: "flex", gap: 8, alignItems: "center" },
  btn: { background: "#1f2a44", border: "1px solid #334155", color: "#e2e8f0", borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontSize: 13 },
  btnGhost: { background: "transparent", border: "1px dashed #334155", color: "#cbd5e1", borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontSize: 13 },
  input: { width: "100%", background: "#0b1220", border: "1px solid #28354a", color: "#e2e8f0", borderRadius: 10, padding: "10px 12px", outline: "none", fontSize: 14 },
  textarea: { width: "100%", minHeight: 72, background: "#0b1220", border: "1px solid #28354a", color: "#e2e8f0", borderRadius: 10, padding: "10px 12px", outline: "none", fontSize: 14, resize: "vertical" },
  modalBackdrop: { position: "fixed", inset: 0, background: "rgba(2,6,23,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 },
  modal: { width: "min(520px, 94vw)", background: "#0b1220", border: "1px solid #28354a", borderRadius: 14, padding: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  badge: { padding: "2px 8px", borderRadius: 999, border: "1px solid #334155", fontSize: 11, color: "#cbd5e1" },
};

const defaultData = () => ({
  columns: {
    todo: { id: "todo", title: "To Do", taskIds: [] },
    inprogress: { id: "inprogress", title: "In Progress", taskIds: [] },
    done: { id: "done", title: "Done", taskIds: [] },
  },
  tasks: {},
  columnOrder: ["todo", "inprogress", "done"],
});

const STORAGE_KEY = "pm-tool-state-v1";
const loadState = () => { try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : defaultData(); } catch { return defaultData(); } };
const saveState = (s) => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {} };

function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div style={styles.modalBackdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3 style={{ margin: 0, fontSize: 18 }}>{title}</h3>
          <button style={styles.btn} onClick={onClose}>Close</button>
        </div>
        <div style={{ display: "grid", gap: 10 }}>{children}</div>
        {footer && <div style={{ marginTop: 12 }}>{footer}</div>}
      </div>
    </div>
  );
}

function TaskForm({ initial = {}, onSubmit }) {
  const [title, setTitle] = useState(initial.title || "");
  const [assignee, setAssignee] = useState(initial.assignee || "");
  const [deadline, setDeadline] = useState(initial.deadline || "");
  const [desc, setDesc] = useState(initial.description || "");

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit({ title, assignee, deadline, description: desc }); }} style={{ display: "grid", gap: 10 }}>
      <input style={styles.input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" required />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <input style={styles.input} value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Assignee (optional)" />
        <input style={styles.input} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </div>
      <textarea style={styles.textarea} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description (optional)" />
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="submit" style={styles.btn}>Save Task</button>
      </div>
    </form>
  );
}

function TaskCard({ task, onEdit, onDelete }) {
  return (
    <div style={styles.task}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 10 }}>
        <div>
          <div style={{ fontWeight: 600 }}>{task.title}</div>
          {task.description && <div style={styles.small}>{task.description}</div>}
        </div>
        <div style={styles.row}>
          <button style={styles.btn} onClick={onEdit}>Edit</button>
          <button style={styles.btn} onClick={onDelete}>Delete</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
        {task.assignee && <span style={styles.badge}>👤 {task.assignee}</span>}
        {task.deadline && <span style={styles.badge}>⏰ {task.deadline}</span>}
        <span style={{ ...styles.small, marginLeft: "auto" }}>ID: {task.id.slice(0, 6)}</span>
      </div>
    </div>
  );
}

function Column({ column, tasks, onAddTaskClick }) {
  return (
    <div style={styles.column}>
      <div style={styles.columnHeader}>
        <div style={styles.columnTitle}>{column.title}</div>
        <button style={styles.btnGhost} onClick={() => onAddTaskClick(column.id)}>+ Add Task</button>
      </div>
      <Droppable droppableId={column.id} type="TASK">
        {(provided, snapshot) => (
          <div ref={provided.innerRef} {...provided.droppableProps}
            style={{ minHeight: 20, transition: "background 150ms", background: snapshot.isDraggingOver ? "#0e1629" : "transparent", borderRadius: 12, padding: 4 }}>
            {tasks.map((task, index) => (
              <Draggable key={task.id} draggableId={task.id} index={index}>
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                    <TaskCard task={task} onEdit={task.onEdit} onDelete={task.onDelete} />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}

export default function ProjectManagementTool() {
  const [state, setState] = useState(defaultData);
  const [modal, setModal] = useState({ open: false, mode: "add", columnId: null, taskId: null });

  useEffect(() => { setState(loadState()); }, []);
  useEffect(() => { saveState(state); }, [state]);

  const hydratedTasksByColumn = useMemo(() => {
    const map = {};
    for (const cid of state.columnOrder) {
      map[cid] = state.columns[cid].taskIds.map((tid) => ({
        ...state.tasks[tid],
        onEdit: () => openEdit(tid),
        onDelete: () => deleteTask(tid),
      }));
    }
    return map;
  }, [state]);

  function onDragEnd(result) {
    const { destination, source, draggableId, type } = result;
    if (!destination) return;
    if (type === "COLUMN") {
      const newOrder = Array.from(state.columnOrder);
      newOrder.splice(source.index, 1);
      newOrder.splice(destination.index, 0, draggableId);
      setState({ ...state, columnOrder: newOrder });
      return;
    }
    const startCol = state.columns[source.droppableId];
    const endCol = state.columns[destination.droppableId];
    if (startCol === endCol) {
      const newTaskIds = Array.from(startCol.taskIds);
      newTaskIds.splice(source.index, 1);
      newTaskIds.splice(destination.index, 0, draggableId);
      const newCol = { ...startCol, taskIds: newTaskIds };
      setState({ ...state, columns: { ...state.columns, [newCol.id]: newCol } });
    } else {
      const startTaskIds = Array.from(startCol.taskIds);
      startTaskIds.splice(source.index, 1);
      const newStart = { ...startCol, taskIds: startTaskIds };
      const endTaskIds = Array.from(endCol.taskIds);
      endTaskIds.splice(destination.index, 0, draggableId);
      const newEnd = { ...endCol, taskIds: endTaskIds };
      setState({ ...state, columns: { ...state.columns, [newStart.id]: newStart, [newEnd.id]: newEnd } });
    }
  }

  function openAdd(columnId) { setModal({ open: true, mode: "add", columnId, taskId: null }); }
  function openEdit(taskId) {
    const columnId = Object.values(state.columns).find((c) => c.taskIds.includes(taskId))?.id || null;
    setModal({ open: true, mode: "edit", columnId, taskId });
  }
  function handleSubmitTask(data) {
    if (modal.mode === "add" && modal.columnId) {
      const id = uuidv4();
      const newTask = { id, ...data };
      setState((prev) => ({
        ...prev,
        tasks: { ...prev.tasks, [id]: newTask },
        columns: { ...prev.columns, [modal.columnId]: { ...prev.columns[modal.columnId], taskIds: [...prev.columns[modal.columnId].taskIds, id] } },
      }));
    } else if (modal.mode === "edit" && modal.taskId) {
      setState((prev) => ({ ...prev, tasks: { ...prev.tasks, [modal.taskId]: { ...prev.tasks[modal.taskId], ...data } } }));
    }
    setModal({ open: false, mode: "add", columnId: null, taskId: null });
  }
  function deleteTask(taskId) {
    const columnId = Object.values(state.columns).find((c) => c.taskIds.includes(taskId))?.id;
    if (!columnId) return;
    setState((prev) => {
      const newTasks = { ...prev.tasks };
      delete newTasks[taskId];
      const newTaskIds = prev.columns[columnId].taskIds.filter((id) => id !== taskId);
      return { ...prev, tasks: newTasks, columns: { ...prev.columns, [columnId]: { ...prev.columns[columnId], taskIds: newTaskIds } } };
    });
  }

  const [newColumnName, setNewColumnName] = useState("");
  function addColumn() {
    const name = newColumnName.trim();
    if (!name) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Math.floor(Math.random() * 999);
    setState((prev) => ({
      ...prev,
      columns: { ...prev.columns, [id]: { id, title: name, taskIds: [] } },
      columnOrder: [...prev.columnOrder, id],
    }));
    setNewColumnName("");
  }
  function deleteColumn(id) {
    if (!window.confirm("Delete column and all its tasks?")) return;
    setState((prev) => {
      const newColumns = { ...prev.columns };
      const taskIds = newColumns[id]?.taskIds || [];
      const newTasks = { ...prev.tasks };
      for (const tid of taskIds) delete newTasks[tid];
      delete newColumns[id];
      return { ...prev, tasks: newTasks, columns: newColumns, columnOrder: prev.columnOrder.filter((c) => c !== id) };
    });
  }

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>Project Management Tool</h1>
          <div style={styles.sub}>Drag & drop tasks • LocalStorage persistence • Minimal CSS</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input style={styles.input} placeholder="New column name (e.g., QA)"
            value={newColumnName} onChange={(e) => setNewColumnName(e.target.value)} />
          <button style={styles.btn} onClick={addColumn}>Add Column</button>
        </div>
      </header>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="all-columns" direction="horizontal" type="COLUMN">
          {(provided) => (
            <div ref={provided.innerRef} {...provided.droppableProps} style={styles.board}>
              {state.columnOrder.map((columnId, index) => {
                const column = state.columns[columnId];
                const tasks = hydratedTasksByColumn[columnId] || [];
                return (
                  <Draggable draggableId={column.id} index={index} key={column.id}>
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.draggableProps}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <div {...provided.dragHandleProps} style={{ cursor: "grab" }}>☰</div>
                            <div style={{ fontWeight: 700 }}>{column.title}</div>
                            <span style={styles.badge}>{tasks.length} tasks</span>
                            <button style={styles.btn} onClick={() => openAdd(column.id)}>+ Task</button>
                            {!["todo", "inprogress", "done"].includes(column.id) && (
                              <button style={styles.btn} onClick={() => deleteColumn(column.id)}>Delete Column</button>
                            )}
                          </div>
                          <Column column={column} tasks={tasks} onAddTaskClick={openAdd} />
                        </div>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <Modal open={modal.open} onClose={() => setModal({ open: false, mode: "add", columnId: null, taskId: null })}
        title={modal.mode === "add" ? "Add Task" : "Edit Task"} footer={null}>
        <TaskForm initial={modal.taskId ? state.tasks[modal.taskId] : {}} onSubmit={handleSubmitTask} />
      </Modal>

      <footer style={{ marginTop: 24, opacity: 0.7, fontSize: 12 }}>
        Tip: You can reorder columns by dragging the ☰ icon next to the column title.
      </footer>
    </div>
  );
}
