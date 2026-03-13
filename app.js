// --- 1. CONFIGURACIÓN DEL ESCENARIO ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#000a08', 0.15); 

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 3;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// --- 2. POST-PROCESADO ---
const composer = new THREE.EffectComposer(renderer);
const renderPass = new THREE.RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new THREE.UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight), 
    1.2, 0.4, 0.1 
);
composer.addPass(bloomPass);

// --- 3. AUDIO REACTIVIDAD ---
let analyzer;
let isAudioPlaying = false;

function initAudio() {
    if (isAudioPlaying) return; 
    const listener = new THREE.AudioListener();
    camera.add(listener);
    const sound = new THREE.Audio(listener);
    const audioLoader = new THREE.AudioLoader();
    
    audioLoader.load('pista1.mp3', (buffer) => {
        sound.setBuffer(buffer);
        sound.setLoop(true);
        sound.setVolume(0.5);
        sound.play();
        isAudioPlaying = true;
    });
    analyzer = new THREE.AudioAnalyser(sound, 32);
}

// --- 4. PARTÍCULAS ---
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 6000;
const posArray = new Float32Array(particlesCount * 3);
for(let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 12;
}
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const originalPositions = posArray.slice(); // Copia para el scroll

const particlesMaterial = new THREE.PointsMaterial({
    size: 0.012,
    color: '#00ffcc',
    transparent: true,
    blending: THREE.AdditiveBlending 
});
const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

// --- 5. LOGO 3D CON SHADER ---
const fontLoader = new THREE.FontLoader();
fontLoader.load('https://threejs.org/examples/fonts/helvetiker_bold.typeface.json', (font) => {
    const textGeometry = new THREE.TextGeometry('KARMAPRAXIS', {
        font: font, size: 0.35, height: 0.1, curveSegments: 20,
        bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02,

        
    });
    textGeometry.center();

    const scannerMaterial = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uScanPos: { value: -2.0 },
            uColor: { value: new THREE.Color('#00ffcc') },
            uAudioBoost: { value: 0.0 } 
        },
        vertexShader: `
            varying vec3 vPosition;
            void main() {
                vPosition = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uScanPos;
            uniform vec3 uColor;
            uniform float uAudioBoost;
            varying vec3 vPosition;
            void main() {
                vec3 baseColor = uColor * (0.2 + uAudioBoost); 
                float scanWidth = 0.15 + (uAudioBoost * 0.1);
                float dist = abs(vPosition.x - uScanPos);
                float scan = smoothstep(scanWidth, 0.0, dist);
                vec3 finalColor = baseColor + (uColor * scan * (5.0 + uAudioBoost * 5.0));
                gl_FragColor = vec4(finalColor, 1.0);
            }
        `,
        transparent: true
    });

    window.logo3D = new THREE.Mesh(textGeometry, scannerMaterial);
    window.logoUniforms = scannerMaterial.uniforms;
    scene.add(window.logo3D);
});

// --- 6. MOUSE E INTERACCIÓN ---
let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX - (window.innerWidth / 2);
    mouseY = e.clientY - (window.innerHeight / 2);
});

// Botón Entrar Único
document.getElementById('btn-entrar').addEventListener('click', () => {
    initAudio();
    const overlay = document.getElementById('overlay');
    const services = document.getElementById('services-overlay');
    const spacer = document.getElementById('scroll-spacer');

    overlay.style.opacity = '0';
    setTimeout(() => { 
        overlay.style.display = 'none'; 
        document.body.style.overflowY = 'auto'; 
        services.style.display = 'flex';
        spacer.style.display = 'block';
    }, 1500);
});

// --- 7. LÓGICA DE SCROLL (ELIMINA EL EMPACHO) ---
window.addEventListener('scroll', () => {
    const scrollPercent = window.scrollY / (document.body.scrollHeight - window.innerHeight);

    // Retirar Logo
    if (window.logo3D) {
        const logoFade = Math.max(0, 1 - (scrollPercent * 5)); 
        window.logo3D.scale.set(logoFade, logoFade, logoFade);
        window.logo3D.position.z = -scrollPercent * 8;
        window.logo3D.visible = logoFade > 0.01;
    }

    // Movimiento Cámara
    camera.position.z = 3 - (scrollPercent * 10);

    // Textos de Sesiones
    const block = document.getElementById('content-block');
    const title = document.getElementById('session-title');
    const desc = document.getElementById('session-desc');

    if (scrollPercent > 0.15) {
        block.style.opacity = "1";
        block.style.filter = "blur(0px)";
        block.style.transform = "translateY(0px)";

        if (scrollPercent < 0.35) {
            title.innerText = "GESTIÓN EMPRESARIAL";
            desc.innerText = "Optimización de estructuras organizativas y eficiencia operativa.";
        } else if (scrollPercent < 0.55) {
            title.innerText = "GESTIÓN COMERCIAL";
            desc.innerText = "Desarrollo de canales de venta y penetración de mercado.";
        } else if (scrollPercent < 0.75) {
            title.innerText = "MARKETING";
            desc.innerText = "Estrategias de marca y crecimiento acelerado.";
        } else if (scrollPercent < 0.90) {
            title.innerText = "DISEÑO & VFX";
            desc.innerText = "Producción visual de alto impacto y renders 3D.";
        } else {
            title.innerText = "IA & TECH";
            desc.innerText = "Automatización inteligente y soluciones tecnológicas.";
        }
    } else {
        block.style.opacity = "0";
        block.style.transform = "translateY(30px)";
    }
});

// --- 8. BUCLE DE ANIMACIÓN ---
const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    const elapsedTime = clock.getElapsedTime();
    let audioForce = (isAudioPlaying && analyzer) ? analyzer.getAverageFrequency() / 100 : 0;

    targetX = mouseX * 0.0008;
    targetY = mouseY * 0.0008;

    particlesMesh.rotation.y = elapsedTime * 0.03 + (audioForce * 0.05);
    particlesMesh.rotation.x += 0.005;

    if (window.logo3D && window.logoUniforms) {
        window.logo3D.position.y = Math.sin(elapsedTime * 0.6) * 0.05;
        window.logo3D.rotation.y += 0.03 * (targetX - window.logo3D.rotation.y);
        window.logo3D.rotation.x += 0.03 * (targetY - window.logo3D.rotation.x);
        
        window.logoUniforms.uScanPos.value = Math.sin(elapsedTime * 1.2) * 2.2;
        window.logoUniforms.uAudioBoost.value = audioForce;
        bloomPass.strength = 1.2 + (audioForce * 1.5);
    }

    composer.render();
}

let ultimaSesion = -1; // Variable para rastrear la sesión actual

window.addEventListener('scroll', () => {
    const scrollPercent = window.scrollY / (document.body.scrollHeight - window.innerHeight);
    const flashSound = document.getElementById('sfx-flash');

    // ... (Mantén tu lógica de partículas y logo igual) ...

    let sesionActual = -1;
    if (scrollPercent > 0.15 && scrollPercent < 0.35) sesionActual = 0;
    else if (scrollPercent < 0.55) sesionActual = 1;
    else if (scrollPercent < 0.75) sesionActual = 2;
    else if (scrollPercent < 0.90) sesionActual = 3;
    else if (scrollPercent >= 0.92) sesionActual = 4;

    // SI LA SESIÓN CAMBIÓ, DISPARA EL FLASH
    if (sesionActual !== ultimaSesion && sesionActual !== -1) {
        flashSound.currentTime = 0; // Reinicia el sonido por si acaso
        flashSound.volume = 0.3;    // Volumen sutil para no asustar
        flashSound.play();
        
        ultimaSesion = sesionActual; // Actualizamos para que no vuelva a sonar hasta la próxima sesión
    }

    // ... (Aquí sigue tu lógica de title.innerText y desc.innerText) ...
});

animate();

window.addEventListener('scroll', () => {
    const scrollPercent = window.scrollY / (document.body.scrollHeight - window.innerHeight);

    // 1. ENSAMBLAJE DE PARTÍCULAS (Recuperado)
    const currentPositions = particlesGeometry.attributes.position.array;
    for(let i = 0; i < particlesCount * 3; i++) {
        const origin = originalPositions[i];
        // Definimos un objetivo (puedes ajustar el -2 para la profundidad)
        const target = (Math.random() - 0.5) * 10; 
        // Esta línea hace la magia del movimiento:
        currentPositions[i] = origin + (target - origin) * Math.min(scrollPercent * 2.5, 1);
    }
    particlesGeometry.attributes.position.needsUpdate = true;

    // 2. RETIRAR LOGO 3D
    if (window.logo3D) {
        const logoFade = Math.max(0, 1 - (scrollPercent * 5)); 
        window.logo3D.scale.set(logoFade, logoFade, logoFade);
        window.logo3D.position.z = -scrollPercent * 8;
        window.logo3D.visible = logoFade > 0.01;
    }

    // 3. MOVIMIENTO DE CÁMARA
    camera.position.z = 3 - (scrollPercent * 10);

    // 4. LÓGICA DE TEXTOS Y FOOTER
    const block = document.getElementById('content-block');
    const title = document.getElementById('session-title');
    const desc = document.getElementById('session-desc');
    const footer = document.getElementById('footer-contact');
    const footerContent = document.getElementById('footer-content');

    if (scrollPercent > 0.15 && scrollPercent < 0.92) {
        // MOSTRAR SERVICIOS
        block.style.opacity = "1";
        block.style.filter = "blur(0px)";
        block.style.transform = "translateY(0px)";
        footer.style.display = "none";

        if (scrollPercent < 0.35) {
            title.innerText = "GESTIÓN EMPRESARIAL";
            desc.innerText = "Optimización de estructuras organizativas y eficiencia operativa.";
        } else if (scrollPercent < 0.55) {
            title.innerText = "GESTIÓN COMERCIAL";
            desc.innerText = "Desarrollo de canales de venta y penetración de mercado.";
        } else if (scrollPercent < 0.75) {
            title.innerText = "MARKETING";
            desc.innerText = "Estrategias de marca y crecimiento acelerado.";
        } else {
            title.innerText = "DISEÑO & VFX";
            desc.innerText = "Producción visual de alto impacto y renders 3D.";
        }

    } else if (scrollPercent >= 0.92) {
        // FINAL CON IMPACTO (FOOTER)
        block.style.opacity = "0";
        footer.style.display = "flex";
        setTimeout(() => {
            footerContent.style.opacity = "1";
            footerContent.style.transform = "scale(1)";
        }, 100);

    } else {
        // INICIO (LOGO SOLO)
        block.style.opacity = "0";
        footer.style.display = "none";
    }
});

// --- CONTROL DE VISIBILIDAD MEJORADO ---
document.addEventListener("visibilitychange", () => {
    const musica = document.getElementById('musica-fondo');

    if (document.hidden) {
        // Pausamos siempre que se oculte
        if (musica) musica.pause();
    } else {
        // Al volver, intentamos reproducir si el overlay ya se quitó
        const overlay = document.getElementById('overlay');
        
        // Si el overlay ya no está visible (display: none), significa que el usuario ya entró
        if (overlay && overlay.style.display === 'none') {
            if (musica) {
                musica.play().catch(error => {
                    console.log("El navegador bloqueó el auto-play al volver, esperando interacción.");
                });
            }
        }
    }
});

function ajustarParaMoviles() {
    const esMovil = window.innerWidth < 768;

    if (window.logo3D) {
        // Si es móvil, reducimos la escala a la mitad (0.5)
        const escala = esMovil ? 0.5 : 1.0;
        window.logo3D.scale.set(escala, escala, escala);
    }

    // Alejamos la cámara en móviles para que las partículas respiren
    if (camera) {
        camera.position.z = esMovil ? 6 : 3; 
    }
}

// Ejecutar al cargar y cada vez que se gire el celular
window.addEventListener('resize', ajustarParaMoviles);
// Un pequeño delay para asegurar que el logo ya cargó
setTimeout(ajustarParaMoviles, 1000);