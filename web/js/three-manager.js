/* === Three.js Scene Manager ===
 * Builds a 3D room that corresponds to the example photo (room-sample.svg).
 * Room: 客厅 (Living Room), 4.2m × 5.4m × 2.8m
 * Key correspondence: Window back-wall right, Door right-wall rear,
 *   Sofa back-wall center, Coffee table center, TV cabinet left-wall. */
window.ThreeManager = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  animationId: null,
  meshes: {},
  _stepGroups: {},   // { stepNum: [meshName, ...] }
  _currentStep: 0,
  _resizeHandler: null,
  _onStepChange: null,  // callback(stepNum, stepName) for UI

  init(containerId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;
    this.dispose();
    this.meshes = {};
    this.modelId = options.modelId || 'generic_reconstruction';
    this.depthMapURL = options.depthMapURL || '';
    this.photoName = options.photoName || '';
    this.photoDataURL = options.photoDataURL || '';

    const rect = container.getBoundingClientRect();
    const vw = rect.width || 800;
    const vh = rect.height || 500;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(vw, vh);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf0f4f8);
    this.scene.fog = new THREE.Fog(0xf0f4f8, 10, 30);

    this.camera = new THREE.PerspectiveCamera(50, vw / vh, 0.1, 50);
    this.camera.position.set(6, 3.5, 8);
    this.camera.lookAt(0, 0, 0);

    this.controls = new window.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 0, 0);
    this.controls.maxPolarAngle = Math.PI / 2 + 0.3;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 15;
    this.controls.update();

    // Lighting
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.camera.left = -10;
    dirLight.shadow.camera.right = 10;
    dirLight.shadow.camera.top = 10;
    dirLight.shadow.camera.bottom = -10;
    this.scene.add(dirLight);
    this.scene.add(new THREE.HemisphereLight(0xddeeff, 0x8899aa, 0.4));

    if (!options.skipRoom) this.buildRoom();

    this._resizeHandler = () => {
      if (!container || !this.renderer) return;
      const r = container.getBoundingClientRect();
      this.renderer.setSize(r.width, r.height);
      this.camera.aspect = r.width / Math.max(r.height, 1);
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this._resizeHandler);

    this.animate();
  },

  /* Build the room matching room-sample.svg layout */
  buildRoom() {
    const dims = window.Pipeline?.dimensions || window.MockData.room.dimensions;
    const W = dims.width;   // 4.2m → x-axis
    const D = dims.depth;   // 5.4m → z-axis
    const H = dims.height;  // 2.8m → y-axis

    const hw = W / 2, hd = D / 2, hh = H / 2;  // half-dimensions

    // Dedicated sample reconstruction path:
    // build a depth-driven mesh from the uploaded photo + generated depth map.
    if ((this.modelId || '').includes('room_sample') && this.depthMapURL) {
      this._buildDepthDrivenSample(W, H, hw, hh);
      return;
    }

    // Read photo-extracted spatial data (if available from upload page)
    const DA = window.Pipeline?.depth || window.DepthAnalysis || {};
    const cc = DA.ceilingColor || { r: 250, g: 250, b: 250 };
    const wc = DA.wallColor    || { r: 240, g: 232, b: 216 };
    const fc = DA.floorColor   || { r: 200, g: 184, b: 157 };
    const toHex = (c) => '#' + [c.r, c.g, c.b].map(v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, '0')).join('');
    const winX = DA.windowX ?? 0.05;     // fraction from left of back wall
    const winW = DA.windowW ?? 0.58;     // fraction of wall width
    const doorOnRight = DA.doorSide !== 'left';  // default right

    this._stepGroups = {};
    let step = 0;

    // === Materials (colored from photo if available) ===
    const wallMat   = new THREE.MeshStandardMaterial({ color: toHex(wc), roughness: 0.85 });
    const floorMat  = new THREE.MeshStandardMaterial({ color: toHex(fc), roughness: 0.7 });
    const ceilMat   = new THREE.MeshStandardMaterial({ color: toHex(cc), roughness: 0.9 });
    const sofaMat   = new THREE.MeshStandardMaterial({ color: 0x6b7d8e, roughness: 0.55 });
    const tableMat  = new THREE.MeshStandardMaterial({ color: 0x8b6f47, roughness: 0.5 });
    const cabinetMat= new THREE.MeshStandardMaterial({ color: 0x6b5b4a, roughness: 0.6 });
    const windowMat = new THREE.MeshStandardMaterial({ color: 0xa8d8ea, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.65 });
    const lampMat   = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.4, metalness: 0.6 });
    const baseboardMat = new THREE.MeshStandardMaterial({ color: 0xa89880, roughness: 0.7 });

    // === Floor ===
    const floor = this._add(new THREE.BoxGeometry(W, 0.05, D), floorMat, 'floor');
    floor.position.y = -hh;
    floor.receiveShadow = true;

    // === Ceiling ===
    const ceiling = this._add(new THREE.BoxGeometry(W, 0.05, D), ceilMat, 'ceiling');
    ceiling.position.y = hh;

    // === Back wall (full, z = -hd) ===
    const backWall = this._add(new THREE.BoxGeometry(W, H, 0.1), wallMat, 'backWall');
    backWall.position.z = -hd;
    backWall.receiveShadow = true;

    // === Side walls: one full, one with door (side from DepthAnalysis) ===
    const fullWallX  = doorOnRight ? -hw : hw;  // opposite side = full wall
    const doorWallX  = doorOnRight ? hw : -hw;  // this side gets the door
    const doorSign    = doorOnRight ? 1 : -1;    // sign for position offsets

    const fullWall = this._add(new THREE.BoxGeometry(0.1, H, D), wallMat.clone(), doorOnRight ? 'leftWall' : 'rightWall');
    fullWall.position.x = fullWallX;
    fullWall.receiveShadow = true;

    // Door wall — two segments flanking the door
    const doorZ  = -hd + D * 0.15;
    const doorW  = 0.9;
    const doorH  = 2.1;
    const seg1D  = hd + doorZ - doorW / 2;
    const seg1Z  = -hd + seg1D / 2;
    const seg2D  = hd - doorZ - doorW / 2;
    const seg2Z  = hd - seg2D / 2;

    if (seg1D > 0.05) {
      const wb = this._add(new THREE.BoxGeometry(0.1, H, seg1D), wallMat.clone(), 'doorWallBack');
      wb.position.set(doorWallX, 0, seg1Z);
      wb.receiveShadow = true;
    }
    if (seg2D > 0.05) {
      const wf = this._add(new THREE.BoxGeometry(0.1, H, seg2D), wallMat.clone(), 'doorWallFront');
      wf.position.set(doorWallX, 0, seg2Z);
      wf.receiveShadow = true;
    }

    // Door frame
    const doorFrame = this._add(
      new THREE.BoxGeometry(0.06, doorH, doorW), wallMat.clone(), 'doorFrame');
    doorFrame.position.set(doorWallX - doorSign * 0.02, -hh + doorH / 2, doorZ);
    doorFrame.material.color.set(0xc8b898);

    const handle = this._add(
      new THREE.SphereGeometry(0.03, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.3, metalness: 0.8 }), 'doorHandle');
    handle.position.set(doorWallX - doorSign * 0.06, -hh + 1.0, doorZ);

    // === Baseboards ===
    const bbH = 0.08, bbT = 0.02;
    const bbBack = this._add(new THREE.BoxGeometry(W - 0.05, bbH, bbT), baseboardMat, 'baseBack');
    bbBack.position.set(0, -hh + bbH / 2, -hd + 0.06);

    // Full wall baseboard
    const bbFull = this._add(new THREE.BoxGeometry(bbT, bbH, D - 0.05), baseboardMat.clone(), 'baseFullWall');
    bbFull.position.set(fullWallX + (doorOnRight ? -1 : 1) * 0.06, -hh + bbH / 2, 0);

    // Door wall baseboards
    if (seg1D > 0.05) {
      const bbD1 = this._add(new THREE.BoxGeometry(bbT, bbH, seg1D - 0.05), baseboardMat.clone(), 'baseDoorBack');
      bbD1.position.set(doorWallX - doorSign * 0.06, -hh + bbH / 2, seg1Z);
    }
    if (seg2D > 0.05) {
      const bbD2 = this._add(new THREE.BoxGeometry(bbT, bbH, seg2D - 0.05), baseboardMat.clone(), 'baseDoorFront');
      bbD2.position.set(doorWallX - doorSign * 0.06, -hh + bbH / 2, seg2Z);
    }

    // === Large window on back wall (position from DepthAnalysis if available) ===
    const winW_actual = W * Math.max(0.3, Math.min(0.85, winW));
    const winH_actual = H * 0.65;
    const winX_actual = -hw + W * Math.max(0.02, Math.min(0.7, winX));  // convert fraction→world coords
    const winGeo = new THREE.BoxGeometry(winW_actual, winH_actual, 0.08);
    // Use PlaneGeometry for window to sit flush
    const winPlane = this._add(
      new THREE.PlaneGeometry(winW_actual, winH_actual), windowMat, 'window');
    winPlane.position.set(winX_actual, 0.2, -hd + 0.06);

    // Window frame
    const frameThick = 0.04, frameWidth = 0.06;
    // Top frame
    const wft = this._add(new THREE.BoxGeometry(winW_actual + frameWidth * 2, frameWidth, frameThick),
      new THREE.MeshStandardMaterial({ color: 0xc0c0c0, roughness: 0.5 }), 'winFrameTop');
    wft.position.set(winX_actual, 0.2 + winH_actual / 2 + frameWidth / 2, -hd + 0.06);
    // Bottom frame (sill)
    const wfb = this._add(new THREE.BoxGeometry(winW_actual + frameWidth * 2, frameWidth, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xd0c0a8, roughness: 0.5 }), 'winSill');
    wfb.position.set(winX_actual, 0.2 - winH_actual / 2 - frameWidth / 2, -hd + 0.04);
    // Vertical mullion
    const wfm = this._add(new THREE.BoxGeometry(frameWidth * 0.7, winH_actual, frameThick),
      new THREE.MeshStandardMaterial({ color: 0xc0c0c0, roughness: 0.5 }), 'winMullion');
    wfm.position.set(winX_actual, 0.2, -hd + 0.06);

    // === Sofa against back wall, centered (proportional to room width) ===
    const sofaX = W * -0.07, sofaLen = W * 0.48, sofaHt = 0.8, sofaDp = 0.9;
    const sofaBody = this._add(new THREE.BoxGeometry(sofaLen, sofaHt, sofaDp), sofaMat, 'sofa');
    sofaBody.position.set(sofaX, -hh + sofaHt / 2, -hd + sofaDp / 2 + 0.05);
    sofaBody.castShadow = true;
    sofaBody.receiveShadow = true;

    // Sofa seat cushion
    const cushion = this._add(new THREE.BoxGeometry(sofaLen - 0.1, 0.3, sofaDp - 0.2), sofaMat, 'sofaSeat');
    cushion.position.set(sofaX, -hh + sofaHt - 0.05, -hd + sofaDp / 2 + 0.05);
    cushion.material = new THREE.MeshStandardMaterial({ color: 0x4a5d6e, roughness: 0.5 });
    cushion.castShadow = true;

    // Sofa legs
    for (let lx of [-sofaLen / 2 + 0.15, sofaLen / 2 - 0.15]) {
      for (let lz of [-sofaDp / 2 + 0.1, sofaDp / 2 - 0.1]) {
        const leg = this._add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6),
          new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.4 }), 'sofaLeg_' + lx + '_' + lz);
        leg.position.set(sofaX + lx, -hh + 0.06, -hd + sofaDp / 2 + lz + 0.05);
      }
    }

    // === Coffee table, center of room (proportional) ===
    const tableX = 0, tableZ = D * 0.11;
    const tableTop = this._add(new THREE.BoxGeometry(W * 0.28, 0.04, D * 0.11), tableMat, 'tableTop');
    tableTop.position.set(tableX, -hh + 0.48, tableZ);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;

    for (let lx = -0.5; lx <= 0.5; lx += 1) {
      for (let lz = -0.2; lz <= 0.2; lz += 0.4) {
        const leg = this._add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), tableMat, 'tLeg_' + lx + '_' + lz);
        leg.position.set(tableX + lx, -hh + 0.22, tableZ + lz);
        leg.castShadow = true;
      }
    }

    // === TV cabinet on left wall (proportional) ===
    const cabX = -hw + 0.35, cabZ = D * 0.06;
    const cabinet = this._add(new THREE.BoxGeometry(W * 0.12, H * 0.32, D * 0.08), cabinetMat, 'cabinet');
    cabinet.position.set(cabX, -hh + 0.45, cabZ);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;

    // TV on cabinet
    const tv = this._add(new THREE.BoxGeometry(0.4, 0.55, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.3, metalness: 0.4 }), 'tv');
    tv.position.set(cabX, -hh + 0.9 + 0.28, cabZ);

    // === Floor lamp in right-back corner ===
    const lampBase = this._add(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 12), lampMat, 'lampBase');
    lampBase.position.set(hw - W * 0.07, -hh + 0.03, -hd + D * 0.09);

    const lampPole = this._add(new THREE.CylinderGeometry(0.015, 0.015, H * 0.57, 8), lampMat, 'lampPole');
    lampPole.position.set(hw - W * 0.07, -hh + H * 0.29, -hd + D * 0.09);

    const lampShade = this._add(new THREE.CylinderGeometry(0.15, 0.2, 0.3, 16),
      new THREE.MeshStandardMaterial({ color: 0xffe8c0, roughness: 0.6, emissive: 0xffe8c0, emissiveIntensity: 0.3 }), 'lampShade');
    lampShade.position.set(hw - W * 0.07, -hh + H * 0.57, -hd + D * 0.09);

    // === Picture frame on back wall, left of window ===
    const picX = -0.9, picY = 0.1, picW = 0.55, picH = 0.7;
    const picFrame = this._add(new THREE.BoxGeometry(picW + 0.04, picH + 0.04, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xd4c8b0, roughness: 0.5 }), 'picFrame');
    picFrame.position.set(picX, picY, -hd + 0.05);

    const picArt = this._add(new THREE.PlaneGeometry(picW - 0.06, picH - 0.06),
      new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.8 }), 'picArt');
    picArt.position.set(picX, picY, -hd + 0.06);

    // === Ceiling light ===
    const clBase = this._add(new THREE.CylinderGeometry(0.05, 0.06, 0.15, 8),
      new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.4 }), 'ceilLightRod');
    clBase.position.set(0, hh - 0.08, 0);

    const clShade = this._add(new THREE.CylinderGeometry(0.25, 0.3, 0.15, 16),
      new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.6, emissive: 0x222222, emissiveIntensity: 0.2 }), 'ceilLight');
    clShade.position.set(0, hh - 0.12, 0);

    // === Grid helper ===
    const grid = new THREE.GridHelper(Math.max(W, D) + 1, 20, 0xcccccc, 0xe5e5e5);
    grid.position.y = -hh + 0.03;
    this.scene.add(grid);
    this.meshes['grid'] = grid;

    // === Point Cloud (RGB→深度→点云重建, per business plan 图2-2/2-3) ===
    this._buildPointCloud(W, D, H, hw, hd, hh, doorWallX, {
      modelId: this.modelId,
      photoName: this.photoName,
      depthMapURL: this.depthMapURL
    });

    // === Organize meshes into step groups for stepped reveal ===
    this._stepGroups = {};
    for (const [name, mesh] of Object.entries(this.meshes)) {
      let step;
      if (name === 'pointCloud') step = 0;
      else if (name.match(/^(floor|ceiling|backWall|fullWall|doorWall|leftWall|rightWall|base)/)) step = 1;
      else if (name.match(/^(window|win|doorFrame|doorHandle)/)) step = 2;
      else step = 3;
      if (!this._stepGroups[step]) this._stepGroups[step] = [];
      this._stepGroups[step].push(name);
    }

    // Hide everything beyond step 0 initially (will be revealed step by step)
    for (let s = 1; s <= 3; s++) {
      (this._stepGroups[s] || []).forEach(name => {
        if (this.meshes[name]) this.meshes[name].visible = false;
      });
    }
    // Point cloud visible by default
    if (this.meshes['pointCloud']) this.meshes['pointCloud'].visible = true;
    this._currentStep = 0;
  },

  _buildDepthDrivenSample(W, H, hw, hh) {
    const D = Math.max(4.8, window.Pipeline?.dimensions?.depth || 5.4);
    const hd = D / 2;
    const loader = new THREE.TextureLoader();
    const photoSrc = this.photoDataURL || window.Pipeline?.photo?.dataURL || window.MockData?.room?.images?.original || '';
    const depthSrc = this.depthMapURL || window.Pipeline?.depth?.depthMapURL || window.MockData?.room?.images?.depthMap || '';
    const photoTex = loader.load(photoSrc);
    const depthTex = loader.load(depthSrc);
    if ('colorSpace' in photoTex && THREE.SRGBColorSpace) photoTex.colorSpace = THREE.SRGBColorSpace;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd7d2c9, roughness: 0.92 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x8b877f, roughness: 0.9 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x8f949c, roughness: 0.62 });

    const floor = this._add(new THREE.BoxGeometry(W, 0.05, D), floorMat, 'sampleFloor');
    floor.position.set(0, -hh, 0);
    floor.receiveShadow = true;

    const backWall = this._add(new THREE.BoxGeometry(W, H, 0.08), wallMat, 'sampleBackWall');
    backWall.position.set(0, 0, -hd);
    const leftWall = this._add(new THREE.BoxGeometry(0.08, H, D), wallMat.clone(), 'sampleLeftWall');
    leftWall.position.set(-hw, 0, 0);
    const rightWall = this._add(new THREE.BoxGeometry(0.08, H, D), wallMat.clone(), 'sampleRightWall');
    rightWall.position.set(hw, 0, 0);
    const ceiling = this._add(new THREE.BoxGeometry(W, 0.05, D), frameMat, 'sampleCeiling');
    ceiling.position.set(0, hh, 0);

    const proj = this._add(
      new THREE.PlaneGeometry(W * 0.95, H * 0.82, 190, 120),
      new THREE.MeshStandardMaterial({
        map: photoTex,
        displacementMap: depthTex,
        displacementScale: 0.85,
        displacementBias: -0.38,
        roughness: 0.88,
        metalness: 0.02
      }),
      'sampleDepthProjection'
    );
    proj.position.set(-0.02, -0.08, -hd + 0.06);
    proj.receiveShadow = true;

    // Bed + quilt (left foreground, matching sample photo composition)
    const bed = this._add(new THREE.BoxGeometry(2.1, 0.44, 1.42), new THREE.MeshStandardMaterial({ color: 0xd5d1ca, roughness: 0.84 }), 'sampleBed');
    bed.position.set(-W * 0.31, -hh + 0.22, -hd + 0.98);
    bed.castShadow = true;
    const quilt = this._add(new THREE.BoxGeometry(1.9, 0.25, 1.08), new THREE.MeshStandardMaterial({ color: 0xe8e5df, roughness: 0.9 }), 'sampleQuilt');
    quilt.position.set(-W * 0.33, -hh + 0.49, -hd + 0.95);
    quilt.castShadow = true;
    const pillowA = this._add(new THREE.BoxGeometry(0.48, 0.15, 0.3), new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.95 }), 'samplePillowA');
    pillowA.position.set(-W * 0.45, -hh + 0.58, -hd + 0.55);
    const pillowB = this._add(new THREE.BoxGeometry(0.42, 0.13, 0.28), new THREE.MeshStandardMaterial({ color: 0xebeadf, roughness: 0.95 }), 'samplePillowB');
    pillowB.position.set(-W * 0.3, -hh + 0.57, -hd + 0.58);

    // Wardrobe at right rear, with a mirror-like panel
    const wardrobe = this._add(new THREE.BoxGeometry(1.18, 2.06, 0.6), new THREE.MeshStandardMaterial({ color: 0xdbd2c5, roughness: 0.74 }), 'sampleWardrobe');
    wardrobe.position.set(W * 0.33, -hh + 1.03, -hd + 0.42);
    wardrobe.castShadow = true;
    const mirrorPanel = this._add(new THREE.BoxGeometry(0.42, 1.15, 0.02), new THREE.MeshStandardMaterial({ color: 0xb6c2cb, roughness: 0.2, metalness: 0.3 }), 'sampleMirrorPanel');
    mirrorPanel.position.set(W * 0.43, -hh + 1.02, -hd + 0.11);

    // Door near right-back side
    const door = this._add(new THREE.BoxGeometry(0.9, 2.02, 0.05), new THREE.MeshStandardMaterial({ color: 0xe1ddd6, roughness: 0.82 }), 'sampleDoor');
    door.position.set(hw - 0.05, -hh + 1.01, -hd + 1.1);
    door.rotation.y = Math.PI / 2;

    // Misc clutter strip along front floor
    const clutter = this._add(new THREE.BoxGeometry(1.7, 0.26, 0.62), new THREE.MeshStandardMaterial({ color: 0x443a32, roughness: 0.92 }), 'sampleClutter');
    clutter.position.set(0.05, -hh + 0.13, -hd + 1.12);
    const bag = this._add(new THREE.BoxGeometry(0.48, 0.42, 0.28), new THREE.MeshStandardMaterial({ color: 0x2a2e3d, roughness: 0.8 }), 'sampleBag');
    bag.position.set(-W * 0.02, -hh + 0.21, -hd + 1.21);
    const stool = this._add(new THREE.BoxGeometry(0.44, 0.52, 0.44), new THREE.MeshStandardMaterial({ color: 0x8a745b, roughness: 0.84 }), 'sampleStool');
    stool.position.set(W * 0.12, -hh + 0.26, -hd + 0.98);

    // Wall decor (string-light like points and a framed poster)
    for (let i = 0; i < 7; i++) {
      const bulb = this._add(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf2d9a3, emissive: 0x453017, emissiveIntensity: 0.55 }), 'sampleBulb' + i);
      bulb.position.set(-W * 0.42 + i * 0.22, hh - 0.45 - Math.sin(i * 0.7) * 0.08, -hd + 0.07);
    }
    const posterFrame = this._add(new THREE.BoxGeometry(0.48, 0.65, 0.03), new THREE.MeshStandardMaterial({ color: 0xc7baa8, roughness: 0.7 }), 'samplePosterFrame');
    posterFrame.position.set(0.2, 0.15, -hd + 0.07);
    const poster = this._add(new THREE.PlaneGeometry(0.4, 0.56), new THREE.MeshStandardMaterial({ color: 0xd5d9db, roughness: 0.8 }), 'samplePoster');
    poster.position.set(0.2, 0.15, -hd + 0.09);

    const grid = new THREE.GridHelper(Math.max(W, D) + 1, 20, 0xd5d9df, 0xe5e7eb);
    grid.position.y = -hh + 0.03;
    this.scene.add(grid);
    this.meshes.grid = grid;

    this.camera.position.set(-0.35, 0.55, 4.75);
    this.controls.target.set(-0.22, -0.18, -1.02);
    this.controls.update();

    this._stepGroups = {
      0: ['sampleDepthProjection'],
      1: ['sampleFloor', 'sampleBackWall', 'sampleLeftWall', 'sampleRightWall', 'sampleCeiling', 'grid'],
      2: ['sampleDoor', 'samplePosterFrame', 'samplePoster', 'sampleMirrorPanel',
        'sampleBulb0', 'sampleBulb1', 'sampleBulb2', 'sampleBulb3', 'sampleBulb4', 'sampleBulb5', 'sampleBulb6'],
      3: ['sampleBed', 'sampleQuilt', 'samplePillowA', 'samplePillowB', 'sampleWardrobe', 'sampleClutter', 'sampleBag', 'sampleStool']
    };
    this._currentStep = 0;
    this.pointCloudCount = 22990;
  },

  /* Build a sparse point cloud representing the reconstructed 3D surface.
     Simulates the Prior DA → point cloud → MoGe pipeline from the business plan. */
  _buildPointCloud(W, D, H, hw, hd, hh, doorWallX, options = {}) {
    const points = [];
    const density = 0.03; // point spacing in meters
    const depthSig = this._signatureFromDepth(options.depthMapURL || '');
    const seedText = (options.modelId || 'generic') + '|' + (options.photoName || '') + '|' + depthSig + '|' + W + '|' + D + '|' + H;
    const rand = this._createSeededRandom(seedText);

    // Helper: add random points on a rectangular face
    function sampleRect(ox, oy, oz, rx, ry, rz, count) {
      for (let i = 0; i < count; i++) {
        const u = rand() - 0.5;
        const v = rand() - 0.5;
        points.push(ox + u * rx, oy + v * ry, oz);
      }
    }

    function sampleRectX(x, count) { sampleRect(x, 0, 0, 0.01, H, D, count); }
    function sampleRectZ(z, count) { sampleRect(0, 0, z, W, H, 0.01, count); }
    function sampleRectY(y, count) { sampleRect(0, y, 0, W, 0.01, D, count); }

    const ptsPerSqM = Math.round(1 / (density * density));
    const wallArea = H * W;
    const sideArea = H * D;
    const floorArea = W * D;

    // Back wall
    sampleRectZ(-hd, Math.round(wallArea * ptsPerSqM * 0.6));
    // Left wall
    sampleRectX(-hw, Math.round(sideArea * ptsPerSqM * 0.6));
    // Right/door wall (front segment)
    const pcSeg2D = hd + (-hd + D * 0.15) - 0.45;
    if (pcSeg2D > 0.3) sampleRectX(doorWallX, Math.round(H * pcSeg2D * ptsPerSqM * 0.5));
    // Floor
    sampleRectY(-hh, Math.round(floorArea * ptsPerSqM * 0.4));
    // Ceiling
    sampleRectY(hh, Math.round(floorArea * ptsPerSqM * 0.3));

    // Sample photo dedicated cluster points to make a stable, recognizable demo model.
    if ((options.modelId || '').includes('room_sample')) {
      this._addCluster(points, rand, { x: W * -0.07, y: -hh + 0.45, z: -hd + 0.55 }, { x: 1.9, y: 0.7, z: 0.8 }, 8500); // sofa
      this._addCluster(points, rand, { x: 0, y: -hh + 0.45, z: D * 0.11 }, { x: 1.2, y: 0.3, z: 0.7 }, 5200); // table
      this._addCluster(points, rand, { x: -hw + 0.35, y: -hh + 0.45, z: D * 0.06 }, { x: 0.5, y: 0.9, z: 0.4 }, 3800); // cabinet/tv
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x8899cc,
      size: 0.03,
      blending: THREE.NormalBlending,
      depthWrite: true,
      transparent: true,
      opacity: 0.6
    });

    const pc = new THREE.Points(geom, mat);
    pc.name = 'pointCloud';
    pc.visible = false; // hidden by default, toggle via layer control
    this.scene.add(pc);
    this.meshes['pointCloud'] = pc;
    this.pointCloudCount = points.length / 3;
  },

  _addCluster(target, rand, center, size, count) {
    for (let i = 0; i < count; i++) {
      const rx = (rand() - 0.5) * size.x;
      const ry = (rand() - 0.5) * size.y;
      const rz = (rand() - 0.5) * size.z;
      target.push(center.x + rx, center.y + ry, center.z + rz);
    }
  },

  _createSeededRandom(seedText) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedText.length; i++) {
      h ^= seedText.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6D2B79F5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  _signatureFromDepth(depthMapURL) {
    const s = String(depthMapURL || '');
    if (!s) return 'no-depth';
    if (s.length <= 48) return s;
    return s.slice(0, 24) + '|' + s.slice(-24);
  },

  _add(geometry, material, name, stepGroup) {
    const mesh = new THREE.Mesh(geometry, material);
    this.scene.add(mesh);
    this.meshes[name] = mesh;
    if (stepGroup !== undefined) {
      if (!this._stepGroups[stepGroup]) this._stepGroups[stepGroup] = [];
      this._stepGroups[stepGroup].push(name);
    }
    return mesh;
  },

  /* Reveal step N (0=point cloud, 1=walls, 2=window+door, 3=furniture) */
  revealStep(stepNum) {
    this._currentStep = stepNum;
    // Show all steps up to current
    for (let s = 0; s <= 4; s++) {
      const names = this._stepGroups[s] || [];
      names.forEach(name => {
        if (this.meshes[name]) this.meshes[name].visible = (s <= stepNum);
      });
    }
    if (this._onStepChange) {
      const stepNames = ['点云重建', '空间结构提取', '门窗检测', '家具摆放', '完成'];
      this._onStepChange(stepNum, stepNames[stepNum] || '');
    }
  },

  animate() {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.animationId = requestAnimationFrame(() => this.animate());
    if (this._wasWalkMode) {
      this._updateWalkMovement();
    } else if (this.controls) {
      this.controls.update();
    }
    this.renderer.render(this.scene, this.camera);
  },

  setView(preset) {
    if (!this.camera || !this.controls) return;
    const dims = window.Pipeline?.dimensions || window.MockData.room.dimensions;
    switch (preset) {
      case 'top':
        this.camera.position.set(0, dims.height + 2, 0.01);
        break;
      case 'front':
        this.camera.position.set(0, 0, dims.depth / 2 + 3);
        break;
      case 'corner':
      default:
        this.camera.position.set(6, 3.5, 8);
        break;
    }
    this.camera.lookAt(0, 0, 0);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  },

	loadGLB(url) {
	    if (this.meshes["glbModel"] && this._glbUrl === url) {
	      this.meshes["glbModel"].visible = true;
	      return;
	    }
	    if (!window.GLTFLoader) {
	      console.warn("GLTFLoader not loaded");
	      return;
	    }
	    this._glbUrl = url;
	    if (this.meshes["glbModel"]) {
	      this.scene.remove(this.meshes["glbModel"]);
	      this.meshes["glbModel"].traverse(c => {
	        if (c.geometry) c.geometry.dispose();
	        if (c.material) { if (Array.isArray(c.material)) c.material.forEach(m => m.dispose()); else c.material.dispose(); }
	      });
	      this.meshes["glbModel"] = null;
	    }
	    if (this._onGlbLoading) this._onGlbLoading(true);
	    const loader = new window.GLTFLoader();
	    loader.load(url, (gltf) => {
	      const model = gltf.scene;
	      model.traverse(child => {
	        if (child.isMesh) {
	          child.castShadow = true;
	          child.receiveShadow = true;
	        }
	      });
	      const box = new THREE.Box3().setFromObject(model);
	      const center = box.getCenter(new THREE.Vector3());
	      const size = box.getSize(new THREE.Vector3());
	      model.position.sub(center);
	      this.scene.add(model);
	      this.meshes["glbModel"] = model;
	      const maxDim = Math.max(size.x, size.y, size.z) || 5;
	      this.camera.position.set(maxDim * 1.5, maxDim * 0.8, maxDim * 1.5);
	      this.controls.target.set(0, 0, 0);
	      this.controls.update();
	      if (this._onGlbLoading) this._onGlbLoading(false);
	      if (this._onStepChange) this._onStepChange(0, "GLB模型已加载");
	    }, undefined, () => {
	      console.error("GLB模型加载失败:", url);
	      if (this._onGlbLoading) this._onGlbLoading(false);
	    });
	  },

	  hideGLB() {
	    if (this.meshes["glbModel"]) this.meshes["glbModel"].visible = false;
	  },

	  switchRoom(roomKey) {
	    const urls = {
	      "改造前": "assets/models/未改造厕所.glb",
	      "改造后": "assets/models/改造后.glb"
	    };
	    if (urls[roomKey]) this.loadGLB(urls[roomKey]);
	  },

  enableWalkMode() {
    if (!window.PointerLockControls || !this.renderer) return;
    this._wasWalkMode = true;
    this._walkMoving = { forward: false, backward: false, left: false, right: false };
    this._walkClock = new THREE.Clock();
    this._walkSpeed = 2.5;

    // Save current orbit state
    this._orbitCamPos = this.camera.position.clone();
    this._orbitTarget = this.controls.target.clone();

    // Switch to PointerLockControls
    this._walkControls = new window.PointerLockControls(this.camera, this.renderer.domElement);
    this._walkControls.lock();

    // Position camera at eye height in the center of the room
    this.camera.position.set(0, 1.6, 0);
    this._walkControls.getObject().position.copy(this.camera.position);

    this._walkControls.addEventListener('lock', () => {
      if (this._onWalkChange) this._onWalkChange(true);
      this._bindWalkKeys();
    });

    this._walkControls.addEventListener('unlock', () => {
      if (this._onWalkChange) this._onWalkChange(false);
      this.disableWalkMode();
    });

    // Hide orbit controls cursor, use pointer lock style
    this.renderer.domElement.style.cursor = 'none';
  },

  disableWalkMode() {
    if (!this._wasWalkMode) return;
    this._wasWalkMode = false;
    this._unbindWalkKeys();
    if (this._walkControls) {
      this._walkControls.unlock();
      this._walkControls.dispose();
      this._walkControls = null;
    }
    this.renderer.domElement.style.cursor = '';

    // Restore orbit controls
    if (this._orbitCamPos) {
      this.camera.position.copy(this._orbitCamPos);
      this.controls.target.copy(this._orbitTarget);
      this.controls.update();
    }
  },

  _bindWalkKeys() {
    this._onKeyDown = (e) => {
      switch (e.code) {
        case 'KeyW': case 'ArrowUp': this._walkMoving.forward = true; break;
        case 'KeyS': case 'ArrowDown': this._walkMoving.backward = true; break;
        case 'KeyA': case 'ArrowLeft': this._walkMoving.left = true; break;
        case 'KeyD': case 'ArrowRight': this._walkMoving.right = true; break;
      }
    };
    this._onKeyUp = (e) => {
      switch (e.code) {
        case 'KeyW': case 'ArrowUp': this._walkMoving.forward = false; break;
        case 'KeyS': case 'ArrowDown': this._walkMoving.backward = false; break;
        case 'KeyA': case 'ArrowLeft': this._walkMoving.left = false; break;
        case 'KeyD': case 'ArrowRight': this._walkMoving.right = false; break;
      }
    };
    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('keyup', this._onKeyUp);
  },

  _unbindWalkKeys() {
    if (this._onKeyDown) document.removeEventListener('keydown', this._onKeyDown);
    if (this._onKeyUp) document.removeEventListener('keyup', this._onKeyUp);
    this._onKeyDown = null;
    this._onKeyUp = null;
    this._walkMoving = null;
  },

  _updateWalkMovement() {
    if (!this._wasWalkMode || !this._walkControls || !this._walkControls.isLocked) return;
    const delta = Math.min(this._walkClock.getDelta(), 0.1);
    const speed = this._walkSpeed * delta;
    const dir = new THREE.Vector3();

    if (this._walkMoving.forward) dir.z -= 1;
    if (this._walkMoving.backward) dir.z += 1;
    if (this._walkMoving.left) dir.x -= 1;
    if (this._walkMoving.right) dir.x += 1;
    if (dir.length() === 0) return;

    dir.normalize();

    // Get camera's forward/right direction (ignore Y for ground-plane movement)
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    forward.y = 0; forward.normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    right.y = 0; right.normalize();

    const move = new THREE.Vector3();
    move.addScaledVector(forward, -dir.z * speed);
    move.addScaledVector(right, dir.x * speed);

    // Collision check: raycast in movement direction
    if (this._checkWalkCollision(move)) {
      // Try sliding along X only
      const moveX = new THREE.Vector3(move.x, 0, 0);
      if (!this._checkWalkCollision(moveX)) {
        this._walkControls.moveRight(move.x);
      }
      // Try sliding along Z only
      const moveZ = new THREE.Vector3(0, 0, move.z);
      if (!this._checkWalkCollision(moveZ)) {
        this._walkControls.moveForward(-move.z);
      }
    } else {
      this._walkControls.moveRight(move.x);
      this._walkControls.moveForward(-move.z);
    }
  },

  _checkWalkCollision(moveVec) {
    if (!this.meshes['glbModel'] || moveVec.length() < 0.001) return false;
    const raycaster = new THREE.Raycaster();
    const origin = this.camera.position.clone();
    const dir = moveVec.clone().normalize();
    const dist = moveVec.length() + 0.15;

    // Cast a slightly thicker ray (multiple rays for better detection)
    const offsets = [
      [0, 0], [-0.2, 0], [0.2, 0], [0, -0.3], [0, 0.3]
    ];
    for (const [ox, oy] of offsets) {
      const o = origin.clone();
      o.x += ox; o.y += oy;
      raycaster.set(o, dir);
      const hits = raycaster.intersectObject(this.meshes['glbModel'], true);
      if (hits.length > 0 && hits[0].distance < dist) return true;
    }
    return false;
  },

  toggleLayer(layer, visible) {
    const groups = {
      'furniture': ['sofa', 'sofaSeat', 'tableTop', 'cabinet', 'tv', 'lampPole', 'lampShade', 'picFrame', 'picArt', 'lampBase',
        'sofaLeg_-0.85_-0.35', 'sofaLeg_-0.85_0.35', 'sofaLeg_0.85_-0.35', 'sofaLeg_0.85_0.35',
        'tLeg_-0.5_-0.2', 'tLeg_-0.5_0.2', 'tLeg_0.5_-0.2', 'tLeg_0.5_0.2',
        'sampleBed', 'sampleQuilt', 'samplePillowA', 'samplePillowB', 'sampleWardrobe', 'sampleClutter', 'sampleBag', 'sampleStool'],
      'walls': ['backWall', 'fullWall', 'doorWallBack', 'doorWallFront', 'doorFrame', 'doorHandle',
        'baseBack', 'baseFullWall', 'baseDoorBack', 'baseDoorFront',
        'sampleBackWall', 'sampleLeftWall', 'sampleRightWall', 'sampleCeiling', 'sampleDoor', 'sampleDepthProjection',
        'sampleMirrorPanel', 'samplePosterFrame', 'samplePoster',
        'sampleBulb0', 'sampleBulb1', 'sampleBulb2', 'sampleBulb3', 'sampleBulb4', 'sampleBulb5', 'sampleBulb6'],
      'grid': ['grid'],
      'pointcloud': ['pointCloud'],
	      'glb': ['glbModel']
    };
    (groups[layer] || []).forEach(name => {
      if (this.meshes[name]) this.meshes[name].visible = visible;
    });
  },

  dispose() {
    if (this._wasWalkMode) this.disableWalkMode();
    if (this.animationId) { cancelAnimationFrame(this.animationId); this.animationId = null; }
    if (this.controls) { this.controls.dispose(); this.controls = null; }
    if (this._walkControls) { this._walkControls.dispose(); this._walkControls = null; }
    if (this.scene) {
      this.scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
          } else {
            if (obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
          }
        }
      });
      this.scene = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode)
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      this.renderer = null;
    }
    if (this._resizeHandler) { window.removeEventListener('resize', this._resizeHandler); this._resizeHandler = null; }
    this.camera = null;
    this.meshes = {};
  }
};
