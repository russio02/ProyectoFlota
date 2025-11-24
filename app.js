// --- 1. CONFIGURACIÓN FIREBASE (PEGA TUS LLAVES REAELS AQUÍ) ---
const firebaseConfig = {
  apiKey: "AIzaSyCCJdqFFyFROhxTHvEV1IjVSF5pkKhabF0",
  authDomain: "prototipoflotas.firebaseapp.com",
  projectId: "prototipoflotas",
  storageBucket: "prototipoflotas.firebasestorage.app",
  messagingSenderId: "100925645964",
  appId: "1:100925645964:web:93fc526ff88e6ed57f87a9"
};

// --- 2. INICIALIZAR (VERSIÓN COMPATIBILIDAD) ---
// Si esto falla, es porque no has copiado los scripts en el HTML
try {
    firebase.initializeApp(firebaseConfig);
    console.log("Firebase inicializado correctamente.");
} catch (e) {
    console.error("Error inicializando Firebase. ¿Pusiste los scripts en el HTML?", e);
    alert("Error crítico: No se pudo conectar con Google. Revisa la consola (F12).");
}

const db = firebase.firestore();

// --- VARIABLES Y DATOS FIJOS ---
const alertasData = [
    { f: "22-11 10:00", b: "AB-12-CD", s: "Frenos", m: "Desgaste 85%", l: "Alta" },
    { f: "22-11 09:30", b: "HJ-KL-99", s: "Aceite", m: "Presión Baja", l: "Media" },
    { f: "21-11 18:45", b: "ZZ-TOP-01", s: "Motor", m: "Temp. 95°C", l: "Baja" }
];
let currentFleet = [];

// --- FUNCIONES DEL SISTEMA ---

// 1. LOGIN
function login() {
    console.log("Intentando iniciar sesión...");
    const u = document.getElementById('user').value;
    const p = document.getElementById('pass').value;
    
    if(u === 'admin' && p === '1234') {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app-ui').style.display = 'block';
        initApp(); // Iniciar la escucha de datos
        addLog("Usuario administrador conectado.");
    } else {
        Swal.fire({icon:'error', title:'Error', text:'Credenciales incorrectas (Prueba: admin/1234)'});
    }
}

// 2. CERRAR SESIÓN
function logout() { location.reload(); }

// 3. NAVEGACIÓN
function nav(view, btn) {
    // Quitar clase activa a todos los botones
    const btns = document.querySelectorAll('.nav-btn');
    for(let i=0; i<btns.length; i++) { btns[i].classList.remove('active'); }
    
    // Activar el actual
    btn.classList.add('active');
    
    // Ocultar todas las vistas
    const views = document.querySelectorAll('.fade-in');
    for(let i=0; i<views.length; i++) { views[i].classList.add('hidden'); }
    
    // Mostrar la elegida
    const target = document.getElementById('view-' + view);
    if(target) target.classList.remove('hidden');
}

// 4. MODALES
function openModal() {
    document.getElementById('edit-id').value = "";
    document.getElementById('in-placa').value = "";
    document.getElementById('in-modelo').value = "";
    document.getElementById('in-km').value = "";
    document.getElementById('modal-title').innerText = "Nuevo Vehículo";
    document.getElementById('modal-bg').style.display = 'flex';
}
function closeModal() { document.getElementById('modal-bg').style.display = 'none'; }

// --- LÓGICA PRINCIPAL ---

function initApp() {
    startFirebaseListener();
    renderStaticData();
    initChart();
}

// ESCUCHAR BASE DE DATOS (REALTIME)
function startFirebaseListener() {
    db.collection("flota").onSnapshot((snapshot) => {
        currentFleet = [];
        const tbody = document.getElementById('table-fleet');
        const tbodyAlerts = document.querySelector('#table-alerts tbody'); // Tabla en pestaña Alertas
        
        if(tbody) tbody.innerHTML = '';
        if(tbodyAlerts) tbodyAlerts.innerHTML = '';
        
        let s = { tot: 0, tal: 0, ale: 0, ops: 0 };

        snapshot.forEach((doc) => {
            let b = doc.data();
            b.id = doc.id;
            currentFleet.push(b);
            s.tot++;

            let badge = 'b-ok';
            if(b.estado === 'En Taller') { badge = 'b-warn'; s.tal++; }
            else if(b.estado === 'Alerta') { badge = 'b-err'; s.ale++; }
            else { s.ops++; }

            // Llenar Tabla FLOTA
            if(tbody) {
                tbody.innerHTML += `
                    <tr>
                        <td style="font-weight:600">${b.placa}</td>
                        <td>${b.modelo}</td>
                        <td style="font-family:monospace">${parseInt(b.km).toLocaleString()} km</td>
                        <td><span class="badge ${badge}">${b.estado}</span></td>
                        <td style="text-align:right;">
                            <button class="btn-icon" onclick="prepareEdit('${b.id}')" style="margin-right:10px; color:#2563eb"><i class="fa-solid fa-pen"></i></button>
                            <button class="btn-icon" onclick="delBus('${b.id}')" style="color:#dc2626"><i class="fa-solid fa-trash"></i></button>
                        </td>
                    </tr>
                `;
            }

            // Llenar Tabla ALERTAS (Si corresponde)
            if(b.estado === 'Alerta' && tbodyAlerts) {
                const fechaHoy = new Date().toLocaleDateString();
                tbodyAlerts.innerHTML += `
                    <tr>
                        <td>${fechaHoy}</td>
                        <td style="font-weight:bold;">${b.placa}</td>
                        <td>Motor (Simulado)</td>
                        <td>Temperatura Crítica detectada</td>
                        <td><span class="badge b-err">ALTA</span></td>
                    </tr>
                `;
            }
        });

        // Actualizar Contadores
        safeText('d-total', s.tot);
        safeText('d-alertas', s.ale);
        safeText('d-taller', s.tal);
        safeText('d-ops', s.ops);
        
        // Actualizar también los IDs alternativos por seguridad
        safeText('dash-total', s.tot);
        safeText('dash-alertas', s.ale);
        safeText('dash-taller', s.tal);
        safeText('dash-ops', s.ops);
    });
}

function safeText(id, val) {
    const el = document.getElementById(id);
    if(el) el.innerText = val;
}

// EDITAR
function prepareEdit(id) {
    const bus = currentFleet.find(b => b.id === id);
    if(bus) {
        document.getElementById('edit-id').value = id;
        document.getElementById('in-placa').value = bus.placa;
        document.getElementById('in-modelo').value = bus.modelo;
        document.getElementById('in-km').value = bus.km;
        document.getElementById('in-estado').value = bus.estado;
        document.getElementById('modal-title').innerText = "Editar Vehículo";
        document.getElementById('modal-bg').style.display = 'flex';
    }
}

// GUARDAR
function saveBus() {
    const id = document.getElementById('edit-id').value;
    const data = {
        placa: document.getElementById('in-placa').value,
        modelo: document.getElementById('in-modelo').value,
        km: Number(document.getElementById('in-km').value),
        estado: document.getElementById('in-estado').value
    };

    const action = id ? db.collection("flota").doc(id).update(data) : db.collection("flota").add(data);

    action.then(() => {
        addLog(id ? `Bus ${data.placa} actualizado.` : `Bus ${data.placa} creado.`);
        Swal.fire({icon:'success', title: id ? 'Actualizado' : 'Creado', timer:1000, showConfirmButton:false});
        closeModal();
    }).catch(e => {
        console.error(e);
        Swal.fire({icon:'error', title:'Error', text:'No se pudo guardar'});
    });
}

// BORRAR
function delBus(id) {
    if(confirm('¿Borrar registro?')) {
        db.collection("flota").doc(id).delete()
            .then(() => addLog("Registro eliminado."));
    }
}

// SIMULAR
function simularDatos() {
    if(currentFleet.length === 0) return Swal.fire('Info', 'Agrega buses primero', 'info');
    const bus = currentFleet[Math.floor(Math.random() * currentFleet.length)];
    const estados = ['Operativo', 'En Taller', 'Alerta'];
    const nuevoEstado = estados[Math.floor(Math.random() * estados.length)];
    const nuevosKm = parseInt(bus.km) + Math.floor(Math.random() * 200) + 10;

    db.collection("flota").doc(bus.id).update({
        km: nuevosKm,
        estado: nuevoEstado
    }).then(() => {
        addLog(`[SIM] Bus ${bus.placa}: Cambio a ${nuevoEstado}`);
        Swal.fire({toast: true, position: 'top-end', icon: 'info', title: `Bus ${bus.placa} simulado`, showConfirmButton: false, timer: 2000});
    });
}

// EXTRAS
function renderStaticData() {
    // Cargar datos fijos en la tabla de alertas si es necesario
    // (El código de arriba ya llena la tabla con datos dinámicos de Alerta, así que esto es opcional)
}

function initChart() {
    const canvas = document.getElementById('chartConsumo');
    if(canvas) {
        new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: ['May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct'],
                datasets: [{ label: 'Litros', data: [1500, 1800, 1200, 2000, 1700, 2100], backgroundColor: '#2563eb', borderRadius: 4 }]
            },
            options: { scales: { y: { beginAtZero: true } }, plugins: { legend: { display: false } } }
        });
    }
}

function addLog(msg) {
    const logDiv = document.getElementById('system-log');
    const time = new Date().toLocaleTimeString();
    if(logDiv) logDiv.innerHTML = `<div style="margin-bottom:5px; font-size:0.8rem; border-bottom:1px solid #eee; padding-bottom:3px;"><span style="color:#2563eb; font-weight:bold;">${time}</span> ${msg}</div>` + logDiv.innerHTML;
}