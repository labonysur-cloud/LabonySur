import * as THREE from 'https://esm.sh/three@0.170.0';
import { RoomEnvironment } from 'https://esm.sh/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';

(function initLiquidSilverLoader() {
    const loaderEl = document.getElementById('loading-screen');
    if (!loaderEl || loaderEl.dataset.liquidInit === 'true') return;
    loaderEl.dataset.liquidInit = 'true';

    // Build clean DOM structure inside #loading-screen
    loaderEl.innerHTML = '';

    const canvas = document.createElement('canvas');
    canvas.className = 'liquid-loader-canvas';
    loaderEl.appendChild(canvas);

    const overlay = document.createElement('div');
    overlay.className = 'liquid-loader-overlay';
    overlay.innerHTML = `
        <div class="liquid-loader-emblem">
            <img src="asset/Chrome Labony Sur Star Logo.png" alt="Labony Sur Emblem">
        </div>
        <div class="liquid-loader-title">Labony Sur</div>
        <div class="liquid-loader-sub">Initializing Portfolio</div>
    `;
    loaderEl.appendChild(overlay);

    // Three.js WebGL Setup
    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 2.4, 5.2);
    camera.lookAt(0, 0, 0);

    // Studio Chrome Environment for liquid mercury/silver reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const ambient = new THREE.AmbientLight(0xdbe7f5, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(-3, 5, 4);
    scene.add(keyLight);

    const coolRim = new THREE.DirectionalLight(0x9ecbff, 2.0);
    coolRim.position.set(4, 2.5, -3);
    scene.add(coolRim);

    const warmAccent = new THREE.DirectionalLight(0xff9f43, 1.1);
    warmAccent.position.set(-4, -1, 2);
    scene.add(warmAccent);

    // High-density fluid plane for silky 3D silver water flow
    const segs = 110;
    const planeGeo = new THREE.PlaneGeometry(16, 12, segs, segs);
    planeGeo.rotateX(-Math.PI / 2);

    const posAttr = planeGeo.attributes.position;
    const basePositions = new Float32Array(posAttr.array.length);
    basePositions.set(posAttr.array);

    const silverLiquidMat = new THREE.MeshPhysicalMaterial({
        color: 0xe6edf5,
        metalness: 1.0,
        roughness: 0.045,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.9,
        side: THREE.DoubleSide
    });

    const liquidMesh = new THREE.Mesh(planeGeo, silverLiquidMat);
    liquidMesh.position.y = -0.35;
    scene.add(liquidMesh);

    function onResize() {
        if (!loaderEl || loaderEl.classList.contains('hidden')) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
    }
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = null;
    let disposed = false;

    function animate(now) {
        if (disposed || loaderEl.classList.contains('hidden')) {
            disposed = true;
            window.removeEventListener('resize', onResize);
            planeGeo.dispose();
            silverLiquidMat.dispose();
            envTexture.dispose();
            pmremGenerator.dispose();
            renderer.dispose();
            return;
        }

        rafId = requestAnimationFrame(animate);
        const t = now * 0.0014;

        // Multi-directional flowing silver water waves
        const arr = posAttr.array;
        for (let i = 0; i < arr.length; i += 3) {
            const x = basePositions[i];
            const z = basePositions[i + 2];
            const dist = Math.sqrt(x * x + z * z);

            const wave1 = Math.sin(x * 0.85 + t * 1.8) * 0.24;
            const wave2 = Math.cos(z * 1.05 - t * 1.45) * 0.21;
            const ripple = Math.sin(dist * 1.6 - t * 2.6) * 0.16;
            const cross = Math.sin((x + z) * 0.65 + t * 1.2) * 0.12;

            arr[i + 1] = wave1 + wave2 + ripple + cross;
        }
        posAttr.needsUpdate = true;
        planeGeo.computeVertexNormals();

        // Subtle camera drift for artistic depth
        camera.position.x = Math.sin(t * 0.45) * 0.35;
        camera.position.y = 2.35 + Math.cos(t * 0.6) * 0.12;
        camera.lookAt(0, -0.15, 0);

        renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);
})();
