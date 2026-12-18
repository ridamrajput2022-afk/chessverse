
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as THREE from 'three';

export function create3DBoard(container, onSquareClick) {
  container.innerHTML = '';

  // ==========================================
  // SCENE AND CAMERA
  // ==========================================

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d16);
  scene.fog = new THREE.Fog(0x090d16, 17, 30);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 550;

  const camera = new THREE.PerspectiveCamera(
    40, width / height, 0.1, 100
  );

  camera.position.set(6, 9, 10);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(width, height);

  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enablePan = false;
  controls.minDistance = 7;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI / 2.05;
  controls.target.set(0, 0, 0);
  controls.update();

  // ==========================================
  // LIGHTING
  // ==========================================

  scene.add(new THREE.HemisphereLight(0xe6edff, 0x392719, 1.35));
  scene.add(new THREE.AmbientLight(0xffffff, 0.38));

  const keyLight = new THREE.DirectionalLight(0xffedcf, 3.2);
  keyLight.position.set(5, 11, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -7;
  keyLight.shadow.camera.right = 7;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 25;
  keyLight.shadow.bias = -0.00025;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const warmRim = new THREE.PointLight(0xd6a45c, 42, 24);
  warmRim.position.set(-5, 5, -4);
  scene.add(warmRim);

  const coolFill = new THREE.PointLight(0x8ca9d8, 24, 22);
  coolFill.position.set(5, 3, -5);
  scene.add(coolFill);

  // ==========================================
  // FLOOR
  // ==========================================

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.82,
      metalness: 0.08
    })
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.46;
  floor.receiveShadow = true;
  scene.add(floor);

  // ==========================================
  // BOARD GROUPS
  // ==========================================

  const boardGroup = new THREE.Group();
  const pieceGroup = new THREE.Group();

  scene.add(boardGroup);
  scene.add(pieceGroup);

  const boardBase = new THREE.Mesh(
    new THREE.BoxGeometry(8.48, 0.34, 8.48),
    new THREE.MeshStandardMaterial({
      color: 0x24150f,
      roughness: 0.3,
      metalness: 0.18
    })
  );

  boardBase.position.y = -0.25;
  boardBase.castShadow = true;
  boardBase.receiveShadow = true;
  boardGroup.add(boardBase);

  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0xb8893e,
    metalness: 0.82,
    roughness: 0.24
  });

  const trimParts = [
    [8.58, 0.035, 0.045, 0, -0.075, -4.27],
    [8.58, 0.035, 0.045, 0, -0.075, 4.27],
    [0.045, 0.035, 8.58, -4.27, -0.075, 0],
    [0.045, 0.035, 8.58, 4.27, -0.075, 0]
  ];

  trimParts.forEach(([w, h, d, x, y, z]) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      trimMaterial
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    boardGroup.add(mesh);
  });

  // ==========================================
  // BOARD SQUARE MATERIALS
  // ==========================================

  const lightMaterial = new THREE.MeshStandardMaterial({
    color: 0xf0dfc2,
    roughness: 0.38,
    metalness: 0.04
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x56301f,
    roughness: 0.32,
    metalness: 0.08
  });

  const selectedMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2c75c,
    roughness: 0.3,
    metalness: 0.22,
    emissive: 0x5a3508,
    emissiveIntensity: 0.18
  });

  const possibleMaterial = new THREE.MeshStandardMaterial({
    color: 0x4e987b,
    roughness: 0.34,
    metalness: 0.08,
    emissive: 0x123c2a,
    emissiveIntensity: 0.14
  });

  const squares = [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.16, 1),
        (row + col) % 2 === 0
          ? lightMaterial
          : darkMaterial
      );

      square.position.set(col - 3.5, 0, row - 3.5);
      square.receiveShadow = true;
      square.userData.square = 'abcdefgh'[col] + (8 - row);

      boardGroup.add(square);
      squares.push(square);
    }
  }

  // ==========================================
  // PIECE MATERIALS
  // ==========================================

  const whiteMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5ead6,
    metalness: 0.24,
    roughness: 0.2
  });

  const blackMaterial = new THREE.MeshStandardMaterial({
    color: 0x111722,
    metalness: 0.48,
    roughness: 0.19
  });

  const goldMaterial = new THREE.MeshStandardMaterial({
    color: 0xd6ad60,
    metalness: 0.88,
    roughness: 0.18
  });

  const jewelMaterial = new THREE.MeshStandardMaterial({
    color: 0x298d9b,
    metalness: 0.6,
    roughness: 0.18
  });

  // ==========================================
  // 3D PIECE CREATION
  // ==========================================

  function createPiece(type, color, x, z, squareName) {
    const group = new THREE.Group();

    const material = color === 'w'
      ? whiteMaterial
      : blackMaterial;

    group.userData.square = squareName;
    group.userData.type = type;
    group.userData.color = color;

    function addMesh(geometry, mat, y, px = 0, pz = 0) {
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(px, y, pz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    }

    function cylinder(top, bottom, h, y, mat = material) {
      return addMesh(
        new THREE.CylinderGeometry(top, bottom, h, 40),
        mat,
        y
      );
    }

    function sphere(radius, y, mat = material) {
      return addMesh(
        new THREE.SphereGeometry(radius, 32, 24),
        mat,
        y
      );
    }

    function ring(radius, tube, y, mat = goldMaterial) {
      const mesh = addMesh(
        new THREE.TorusGeometry(radius, tube, 12, 48),
        mat,
        y
      );

      mesh.rotation.x = Math.PI / 2;
      return mesh;
    }

    function lathe(points, mat = material) {
      const geometry = new THREE.LatheGeometry(
        points.map(([r, h]) => new THREE.Vector2(r, h)),
        48
      );

      return addMesh(geometry, mat, 0);
    }

    // Common base
    cylinder(0.34, 0.39, 0.12, 0.13);
    cylinder(0.30, 0.34, 0.055, 0.218, goldMaterial);
    cylinder(0.28, 0.30, 0.09, 0.29);
    ring(0.29, 0.018, 0.34);

    if (type === 'k') {
      lathe([
        [0.27, 0.34], [0.25, 0.43],
        [0.19, 0.55], [0.15, 0.75],
        [0.18, 0.85], [0.24, 0.94],
        [0.25, 1.00]
      ]);

      ring(0.24, 0.023, 0.47);
      ring(0.17, 0.02, 0.78);
      ring(0.25, 0.025, 0.99);

      cylinder(0.23, 0.25, 0.10, 1.05, goldMaterial);
      cylinder(0.18, 0.23, 0.19, 1.18);
      cylinder(0.035, 0.035, 0.36, 1.45, goldMaterial);

      addMesh(
        new THREE.BoxGeometry(0.25, 0.055, 0.07),
        goldMaterial,
        1.48
      );

      sphere(0.055, 1.65, jewelMaterial);
    }

    else if (type === 'q') {
      lathe([
        [0.27, 0.34], [0.24, 0.43],
        [0.19, 0.56], [0.14, 0.76],
        [0.18, 0.85], [0.24, 0.95],
        [0.25, 1.00]
      ]);

      ring(0.24, 0.022, 0.47);
      ring(0.17, 0.022, 0.78);
      ring(0.25, 0.025, 0.99);

      cylinder(0.24, 0.25, 0.09, 1.05, goldMaterial);
      sphere(0.19, 1.17);

      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;

        const point = new THREE.Mesh(
          new THREE.ConeGeometry(0.055, 0.24, 16),
          goldMaterial
        );

        point.position.set(
          Math.cos(angle) * 0.16,
          1.34,
          Math.sin(angle) * 0.16
        );

        group.add(point);
      }

      sphere(0.075, 1.40, jewelMaterial);
    }

    else if (type === 'r') {
      lathe([
        [0.27, 0.34], [0.25, 0.43],
        [0.22, 0.51], [0.22, 0.90],
        [0.26, 0.98]
      ]);

      ring(0.23, 0.023, 0.50);
      ring(0.25, 0.025, 0.96);

      cylinder(0.29, 0.25, 0.10, 1.02, goldMaterial);
      cylinder(0.29, 0.29, 0.12, 1.13);

      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;

        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.17, 0.12),
          material
        );

        block.position.set(
          Math.cos(angle) * 0.22,
          1.26,
          Math.sin(angle) * 0.22
        );

        group.add(block);
      }
    }

    else if (type === 'b') {
      lathe([
        [0.27, 0.34], [0.24, 0.44],
        [0.18, 0.58], [0.14, 0.78],
        [0.18, 0.90], [0.22, 0.98]
      ]);

      ring(0.23, 0.022, 0.48);
      ring(0.17, 0.02, 0.83);
      sphere(0.19, 1.03);

      addMesh(
        new THREE.ConeGeometry(0.19, 0.38, 32),
        material,
        1.29
      );

      sphere(0.045, 1.49, goldMaterial);
    }

    else if (type === 'n') {
      lathe([
        [0.27, 0.34], [0.24, 0.44],
        [0.19, 0.58], [0.16, 0.76],
        [0.22, 0.88]
      ]);

      ring(0.23, 0.023, 0.48);

      const shape = new THREE.Shape();

      shape.moveTo(-0.20, 0);
      shape.quadraticCurveTo(-0.29, 0.20, -0.18, 0.38);
      shape.quadraticCurveTo(-0.10, 0.53, -0.16, 0.72);
      shape.lineTo(-0.09, 0.92);
      shape.lineTo(0.02, 0.78);
      shape.quadraticCurveTo(0.19, 0.81, 0.23, 0.64);
      shape.lineTo(0.31, 0.56);
      shape.lineTo(0.20, 0.48);
      shape.quadraticCurveTo(0.14, 0.30, 0.03, 0.22);
      shape.quadraticCurveTo(-0.03, 0.10, -0.20, 0);

      const horseGeometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.13,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.035,
        bevelThickness: 0.035
      });

      const horse = addMesh(horseGeometry, material, 0.70);
      horse.position.x = 0.015;
      horse.rotation.y = Math.PI;

      sphere(0.025, 1.22, goldMaterial);
    }

    else if (type === 'p') {
      lathe([
        [0.25, 0.34], [0.22, 0.42],
        [0.17, 0.54], [0.13, 0.68],
        [0.16, 0.78]
      ]);

      ring(0.21, 0.018, 0.47);
      sphere(0.17, 0.94);
      ring(0.14, 0.015, 0.78, goldMaterial);
    }

    group.position.set(x, 0, z);
    pieceGroup.add(group);

    return group;
  }

  // ==========================================
  // 2D BOARD
  // ==========================================

  const board2D = document.createElement('div');
  board2D.className = 'cv-2d-board';

  Object.assign(board2D.style, {
    display: 'none',
    width: 'min(100%, 620px)',
    aspectRatio: '1 / 1',
    gridTemplateColumns: 'repeat(8, 1fr)',
    gridTemplateRows: 'repeat(8, 1fr)',
    margin: 'auto',
    border: '5px solid #b8893e',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 15px 40px #0008'
  });

  container.appendChild(board2D);

  const pieceIcons = {
    wk: '♔', wq: '♕', wr: '♖',
    wb: '♗', wn: '♘', wp: '♙',
    bk: '♚', bq: '♛', br: '♜',
    bb: '♝', bn: '♞', bp: '♟'
  };

  const squareButtons = [];

  for (let i = 0; i < 64; i++) {
    const button = document.createElement('button');
    button.type = 'button';

    Object.assign(button.style, {
      border: 'none',
      padding: '0',
      margin: '0',
      minWidth: '0',
      minHeight: '0',
      display: 'grid',
      placeItems: 'center',
      fontSize: 'clamp(24px, 6vw, 54px)',
      cursor: 'pointer',
      aspectRatio: '1',
      fontFamily: 'Arial, sans-serif',
      lineHeight: '1',
      textShadow: '0 2px 3px #0005'
    });

    button.addEventListener('click', () => {
      if (button.dataset.square) {
        onSquareClick(button.dataset.square);
      }
    });

    board2D.appendChild(button);
    squareButtons.push(button);
  }

  let currentOrientation = 'white';
  let currentView = '3d';

  function render2DBoard(board, selectedSquare, legalMoves) {
    if (!board) return;

    for (let i = 0; i < 64; i++) {
      const visualRow = Math.floor(i / 8);
      const visualCol = i % 8;

      const row = currentOrientation === 'white'
        ? visualRow
        : 7 - visualRow;

      const col = currentOrientation === 'white'
        ? visualCol
        : 7 - visualCol;

      const name = 'abcdefgh'[col] + (8 - row);
      const piece = board[row][col];
      const button = squareButtons[i];

      button.dataset.square = name;
      button.textContent = piece
        ? pieceIcons[piece.color + piece.type]
        : '';

      const isLight = (visualRow + visualCol) % 2 === 0;
      const isSelected = name === selectedSquare;
      const isLegal = legalMoves.some(move => move.to === name);

      button.style.background = isSelected
        ? '#e8bd4f'
        : isLegal
          ? '#64a88a'
          : isLight
            ? '#f0dfc2'
            : '#56301f';

      // White pieces need a dark outline to remain visible.
      button.style.color = piece?.color === 'b'
        ? '#111722'
        : '#ffffff';

      button.style.webkitTextStroke = piece?.color === 'w'
        ? '1.2px #65452f'
        : '0.5px #000000';

      button.style.textShadow = piece?.color === 'w'
        ? '0 2px 3px #000000, 0 0 2px #000000'
        : '0 2px 3px #000000';
    }
  }

  // ==========================================
  // BOARD STATE
  // ==========================================

  let pieceMap = new Map();

  let latestBoard = null;
  let latestSelectedSquare = null;
  let latestLegalMoves = [];

  // ==========================================
  // UPDATE BOARD
  // ==========================================

  function resetBoard(board, selectedSquare, legalMoves) {
    pieceGroup.clear();
    pieceMap.clear();

    updateBoard(board, selectedSquare, legalMoves);
  }

  function updateBoard(
    board,
    selectedSquare,
    legalMoves,
    moveAnimations = []
  ) {
    latestBoard = board;
    latestSelectedSquare = selectedSquare;
    latestLegalMoves = legalMoves;

    const nextPieceMap = new Map();
    const matchedOldPieces = new Set();
    const oldPieces = [...pieceMap.entries()];

    const now = performance.now();
    const moveDuration = 320;

    const preferredSources = new Map();

    moveAnimations.forEach(move => {
      preferredSources.set(move.to, move.from);
    });

    board.forEach((row, rowIndex) => {
      row.forEach((piece, colIndex) => {
        if (!piece) return;

        const square = 'abcdefgh'[colIndex] + (8 - rowIndex);
        const targetX = colIndex - 3.5;
        const targetZ = rowIndex - 3.5;

        const existing = pieceMap.get(square);

        if (
          existing &&
          existing.userData.type === piece.type &&
          existing.userData.color === piece.color
        ) {
          matchedOldPieces.add(square);
          existing.userData.square = square;
          nextPieceMap.set(square, existing);
          return;
        }

        let bestMatch = null;
        const preferredSource = preferredSources.get(square);

        if (preferredSource) {
          const sourceGroup = pieceMap.get(preferredSource);

          if (
            sourceGroup &&
            !matchedOldPieces.has(preferredSource) &&
            sourceGroup.userData.type === piece.type &&
            sourceGroup.userData.color === piece.color
          ) {
            bestMatch = {
              square: preferredSource,
              group: sourceGroup
            };
          }
        }

        if (!bestMatch) {
          let bestDistance = Infinity;

          for (const [oldSquare, oldGroup] of oldPieces) {
            if (matchedOldPieces.has(oldSquare)) continue;

            if (
              oldGroup.userData.type !== piece.type ||
              oldGroup.userData.color !== piece.color
            ) continue;

            const dx = oldGroup.position.x - targetX;
            const dz = oldGroup.position.z - targetZ;
            const distance = dx * dx + dz * dz;

            if (distance < bestDistance) {
              bestDistance = distance;
              bestMatch = {
                square: oldSquare,
                group: oldGroup
              };
            }
          }
        }

        let group;

        if (bestMatch) {
          group = bestMatch.group;
          matchedOldPieces.add(bestMatch.square);

          group.userData.square = square;
          group.userData.animation = {
            type: 'move',
            startX: group.position.x,
            startZ: group.position.z,
            targetX,
            targetZ,
            startTime: now,
            duration: moveDuration
          };
        } else {
          group = createPiece(
            piece.type,
            piece.color,
            targetX,
            targetZ,
            square
          );
        }

        nextPieceMap.set(square, group);
      });
    });

    // Animate captured pieces away.
    for (const [oldSquare, group] of oldPieces) {
      if (matchedOldPieces.has(oldSquare)) continue;

      group.userData.square = null;
      group.userData.animation = {
        type: 'remove',
        startTime: now,
        duration: 220,
        startY: group.position.y,
        startScale: group.scale.x
      };
    }

    pieceMap = nextPieceMap;

    // Highlight 3D squares.
    squares.forEach(square => {
      const name = square.userData.square;
      const isSelected = name === selectedSquare;
      const isPossible = legalMoves.some(move => move.to === name);

      square.material = isSelected
        ? selectedMaterial
        : isPossible
          ? possibleMaterial
          : (
              (Number(name[1]) + 'abcdefgh'.indexOf(name[0])) % 2 === 0
                ? lightMaterial
                : darkMaterial
            );
    });

    render2DBoard(board, selectedSquare, legalMoves);
  }

  // ==========================================
  // PIECE ANIMATIONS
  // ==========================================

  function updatePieceAnimations() {
    const now = performance.now();

    pieceGroup.children.slice().forEach(group => {
      const animation = group.userData.animation;
      if (!animation) return;

      const progress = Math.min(
        (now - animation.startTime) / animation.duration,
        1
      );

      const eased = progress * progress * (3 - 2 * progress);

      if (animation.type === 'move') {
        group.position.x =
          animation.startX +
          (animation.targetX - animation.startX) * eased;

        group.position.z =
          animation.startZ +
          (animation.targetZ - animation.startZ) * eased;

        group.position.y = Math.sin(progress * Math.PI) * 0.32;

        if (progress >= 1) {
          group.position.set(
            animation.targetX,
            0,
            animation.targetZ
          );

          delete group.userData.animation;
        }
      }

      if (animation.type === 'remove') {
        group.position.y = animation.startY - eased * 0.65;

        const scale = animation.startScale * (1 - eased);
        group.scale.setScalar(Math.max(0, scale));

        if (progress >= 1) {
          pieceGroup.remove(group);
          delete group.userData.animation;
        }
      }
    });
  }

  // ==========================================
  // 3D CLICK DETECTION
  // ==========================================

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const handleBoardClick = event => {
    if (currentView !== '3d') return;

    const rect = renderer.domElement.getBoundingClientRect();

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(
      [...pieceGroup.children, ...boardGroup.children],
      true
    );

    if (!hits.length) return;

    let object = hits[0].object;

    while (object && !object.userData.square) {
      object = object.parent;
    }

    if (object?.userData.square) {
      onSquareClick(object.userData.square);
    }
  };

  renderer.domElement.addEventListener('click', handleBoardClick);

  // ==========================================
  // ORIENTATION AND VIEW CONTROLS
  // ==========================================

  let orientationLocked = false;

  function setViewMode(mode) {
    currentView = mode === '2d' ? '2d' : '3d';

    renderer.domElement.style.display =
      currentView === '3d' ? 'block' : 'none';

    board2D.style.display =
      currentView === '2d' ? 'grid' : 'none';

    if (currentView === '2d' && latestBoard) {
      render2DBoard(
        latestBoard,
        latestSelectedSquare,
        latestLegalMoves
      );
    }

    if (currentView === '3d') {
      const w = container.clientWidth;
      const h = container.clientHeight;

      if (w && h) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    }
  }

  function setOrientation(orientation) {
    // Orientation selection still works when camera rotation is locked.
    currentOrientation = orientation === 'black'
      ? 'black'
      : 'white';

    const rotation = currentOrientation === 'black'
      ? Math.PI
      : 0;

    boardGroup.rotation.y = rotation;
    pieceGroup.rotation.y = rotation;

    if (latestBoard) {
      render2DBoard(
        latestBoard,
        latestSelectedSquare,
        latestLegalMoves
      );
    }
  }

  function setOrientationLock(locked) {
    orientationLocked = Boolean(locked);

    // Prevent the user from rotating the 3D camera manually.
    controls.enableRotate = !orientationLocked;
  }

  // ==========================================
  // ANIMATION LOOP
  // ==========================================

  let animationFrameId;

  function animate() {
    animationFrameId = requestAnimationFrame(animate);

    updatePieceAnimations();
    controls.update();

    if (currentView === '3d') {
      renderer.render(scene, camera);
    }
  }

  animate();

  // ==========================================
  // RESPONSIVE RESIZING
  // ==========================================

  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;

    if (!w || !h) return;

    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  resizeObserver.observe(container);

  // ==========================================
  // PUBLIC BOARD API
  // ==========================================

  return {
    updateBoard,
    resetBoard,
    setViewMode,
    setOrientation,
    setOrientationLock,

    destroy() {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();

      renderer.domElement.removeEventListener(
        'click',
        handleBoardClick
      );

      controls.dispose();
      renderer.dispose();

      container.innerHTML = '';
    }
  };
}
