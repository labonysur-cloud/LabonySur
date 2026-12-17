import * as THREE from 'https://esm.sh/three@0.170.0';
import { RoomEnvironment } from 'https://esm.sh/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';

(function initLiquidSilverLoader() {
    const loaderEl = document.getElementById('loading-screen');
    if (!loaderEl || loaderEl.dataset.liquidInit === 'true') return;
    loaderEl.dataset.liquidInit = 'true';

    // Pure dark canvas, no logo or text overlay
    loaderEl.innerHTML = '';

    const canvas = document.createElement('canvas');
    canvas.className = 'liquid-loader-canvas';
    loaderEl.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.45, 7.2);
    camera.lookAt(0, 0, 0);

    // Studio Chrome Environment for crisp liquid silver highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(-3, 4, 5);
    scene.add(keyLight);

    const coolRim = new THREE.DirectionalLight(0xa8d0ff, 2.2);
    coolRim.position.set(4, 2, -2);
    scene.add(coolRim);

    const warmRim = new THREE.DirectionalLight(0xffcf87, 1.2);
    warmRim.position.set(-2, -3, 3);
    scene.add(warmRim);

    const silverMat = new THREE.MeshPhysicalMaterial({
        color: 0xeaf0f6,
        metalness: 1.0,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2.0
    });

    // 5 thin, delicate flowing 3D liquid silver wave streams across the center
    const ribbonConfigs = [
        { amp: 0.24, freq: 1.15, speed: 2.1, phase: 0.0, yOff: 0.06, zOff: 0.15, radius: 0.028 },
        { amp: 0.19, freq: 1.45, speed: 1.75, phase: 1.2, yOff: -0.02, zOff: 0.0, radius: 0.022 },
        { amp: 0.28, freq: 0.95, speed: 2.4, phase: 2.3, yOff: 0.01, zOff: -0.15, radius: 0.019 },
        { amp: 0.15, freq: 1.75, speed: 1.5, phase: 3.5, yOff: -0.08, zOff: 0.25, radius: 0.015 },
        { amp: 0.21, freq: 1.3, speed: 1.95, phase: 4.7, yOff: 0.09, zOff: -0.25, radius: 0.014 }
    ];

    const POINTS = 96;
    const SPAN = 9.2;
    const ribbons = ribbonConfigs.map((cfg) => {
        const pts = [];
        for (let i = 0; i <= POINTS; i++) {
            const u = i / POINTS;
            const x = (u - 0.5) * SPAN;
            pts.push(new THREE.Vector3(x, cfg.yOff, cfg.zOff));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, POINTS, cfg.radius, 12, false);
        const mesh = new THREE.Mesh(geo, silverMat);
        scene.add(mesh);
        return { cfg, pts, curve, mesh };
    });

    function onResize() {
        if (!loaderEl || loaderEl.classList.contains('hidden')) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
    }
    window.addEventListener('resize', onResize, { passive: true });

    let disposed = false;

    function animate(now) {
        if (disposed || loaderEl.classList.contains('hidden')) {
            disposed = true;
            window.removeEventListener('resize', onResize);
            ribbons.forEach((r) => r.mesh.geometry.dispose());
            silverMat.dispose();
            envTexture.dispose();
            pmremGenerator.dispose();
            renderer.dispose();
            return;
        }

        requestAnimationFrame(animate);
        const t = now * 0.0014;

        ribbons.forEach(({ cfg, pts, mesh }) => {
            for (let i = 0; i <= POINTS; i++) {
                const u = i / POINTS;
                const x = (u - 0.5) * SPAN;
                // Taper amplitude gently at left/right edges for graceful silhouette
                const envelope = Math.sin(u * Math.PI);
                const y =
                    cfg.yOff +
                    envelope *
                        (Math.sin(x * cfg.freq - t * cfg.speed + cfg.phase) * cfg.amp +
                            Math.cos(x * cfg.freq * 1.6 + t * (cfg.speed * 0.7)) * (cfg.amp * 0.35));
                const z =
                    cfg.zOff +
                    envelope * Math.sin(x * cfg.freq * 0.9 - t * (cfg.speed * 0.8) + cfg.phase) * 0.22;
                pts[i].set(x, y, z);
            }
            const nextGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), POINTS, cfg.radius, 12, false);
            mesh.geometry.dispose();
            mesh.geometry = nextGeo;
        });

        renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
})();
