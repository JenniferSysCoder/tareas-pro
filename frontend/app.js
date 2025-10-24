const API = "http://localhost:3000";
const $lista = document.getElementById("lista");
const $titulo = document.getElementById("titulo");
const $agregar = document.getElementById("agregar");

$agregar.onclick = agregarTarea;
$titulo.onkeydown = (e) => (e.key === "Enter" ? agregarTarea() : null);

async function cargarTareas() {
  try {
    const res = await fetch(`${API}/tareas`);
    const data = await res.json();
    render(data);
  } catch {
    alert("Error al cargar tareas");
  }
}

function render(tareas) {
  $lista.innerHTML = "";
  for (const t of tareas) {
    const li = document.createElement("li");
    li.className = `item ${t.completada ? "completada" : ""}`;
    li.innerHTML = `
      <span class="titulo">${escapeHtml(t.titulo)}</span>
      <div class="btns">
        <button class="edit">Editar</button>
        <button class="toggle">${t.completada ? "Desmarcar" : "Completar"}</button>
        <button class="delete">Eliminar</button>
      </div>`;
    li.querySelector(".edit").onclick = () => editarTarea(t.id, t.titulo);
    li.querySelector(".toggle").onclick = () => cambiarEstado(t.id, !t.completada);
    li.querySelector(".delete").onclick = () => eliminarTarea(t.id);
    $lista.appendChild(li);
  }
}

async function agregarTarea() {
  const titulo = $titulo.value.trim();
  if (!titulo) return;
  try {
    const res = await fetch(`${API}/tareas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo })
    });
    if (!res.ok) throw new Error();
    $titulo.value = "";
    cargarTareas();
  } catch {
    alert("No se pudo crear la tarea");
  }
}

async function editarTarea(id, tituloActual) {
  const nuevo = prompt("Nuevo título:", tituloActual || "");
  if (nuevo === null) return; // cancel
  const titulo = nuevo.trim();
  if (!titulo) return alert("El título no puede estar vacío");
  try {
    const res = await fetch(`${API}/tareas/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo })
    });
    if (!res.ok) throw new Error();
    cargarTareas();
  } catch {
    alert("No se pudo actualizar el título");
  }
}

async function cambiarEstado(id, completada) {
  try {
    const res = await fetch(`${API}/tareas/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completada })
    });
    if (!res.ok) throw new Error();
    cargarTareas();
  } catch {
    alert("No se pudo actualizar el estado");
  }
}

async function eliminarTarea(id) {
  try {
    const res = await fetch(`${API}/tareas/${id}`, { method: "DELETE" });
    if (res.status !== 204) throw new Error();
    cargarTareas();
  } catch {
    alert("No se pudo eliminar");
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[c]));
}

cargarTareas();
