
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as THREE from 'three';

export function create3DBoard(container, onSquareClick) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x10131c);

  const camera = new THREE.PerspectiveCamera(
    40,
    container.clientWidth / container.clientHeight,
    0.1,
    100
  );

  camera.position.set(6, 9, 10);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.setSize(container.clientWidth, container.clientHeight);

  container.innerHTML = '';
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

  // LIGHTING
  scene.add(new THREE.AmbientLight(0xffffff, 1.8));

  const light = new THREE.DirectionalLight(0xffffff, 2.5);
  light.position.set(5, 10, 5);
  scene.add(light);

  const fillLight = new THREE.PointLight(0xd6ad75, 35, 30);
  fillLight.position.set(-5, 6, -4);
  scene.add(fillLight);

  // BOARD
  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const squares = [];
  const pieceGroup = new THREE.Group();
  scene.add(pieceGroup);

  const lightMaterial = new THREE.MeshStandardMaterial({
    color: 0xe8d5b5,
    roughness: 0.65
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x70452e,
    roughness: 0.55
  });

  const selectedMaterial = new THREE.MeshStandardMaterial({
    color: 0xe6c34a,
    roughness: 0.5
  });

  const possibleMaterial = new THREE.MeshStandardMaterial({
    color: 0x72a66a,
    roughness: 0.5
  });

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const geometry = new THREE.BoxGeometry(1, 0.16, 1);

      const material = (row + col) % 2 === 0
        ? lightMaterial
        : darkMaterial;

      const square = new THREE.Mesh(geometry, material);
      square.position.set(col - 3.5, 0, row - 3.5);

      square.userData.square = 'abcdefgh'[col] + (8 - row);

      boardGroup.add(square);
      squares.push(square);
    }
  }

  // PREMIUM PIECE MATERIALS
  const whiteMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4e8d0,
    metalness: 0.18,
    roughness: 0.25
  });

  const blackMaterial = new THREE.MeshStandardMaterial({
    color: 0x171a23,
    metalness: 0.35,
    roughness: 0.23
  });

  const goldMaterial = new THREE.MeshStandardMaterial({
    color: 0xc99b43,
    metalness: 0.8,
    roughness: 0.23
  });

  const jewelMaterial = new THREE.MeshStandardMaterial({
    color: 0x298d9b,
    metalness: 0.6,
    roughness: 0.18
  });

  // PIECE BUILDING HELPERS
  function createPiece(type, color, x, z, squareName) {
    const group = new THREE.Group();

    const material = color === 'w'
      ? whiteMaterial
      : blackMaterial;

    function addMesh(geometry, mat, y, px = 0, pz = 0) {
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(px, y, pz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    }

    function cylinder(top, bottom, height, y, mat = material, segments = 40) {
      return addMesh(
        new THREE.CylinderGeometry(top, bottom, height, segments),
        mat,
        y
      );
    }

    function sphere(radius, y, mat = material, px = 0, pz = 0) {
      return addMesh(
        new THREE.SphereGeometry(radius, 32, 24),
        mat,
        y,
        px,
        pz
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
        points.map(([radius, height]) => new THREE.Vector2(radius, height)),
        48
      );
      return addMesh(geometry, mat, 0);
    }

    // Shared decorative base
    cylinder(0.34, 0.39, 0.12, 0.13);
    cylinder(0.30, 0.34, 0.055, 0.218, goldMaterial);
    cylinder(0.28, 0.30, 0.09, 0.29);
    ring(0.29, 0.018, 0.34);

    // KING
    if (type === 'k') {
      lathe([
        [0.27, 0.34],
        [0.25, 0.43],
        [0.19, 0.55],
        [0.15, 0.75],
        [0.18, 0.85],
        [0.24, 0.94],
        [0.25, 1.00]
      ]);

      ring(0.24, 0.023, 0.47);
      ring(0.17, 0.02, 0.78);
      ring(0.25, 0.025, 0.99);

      cylinder(0.23, 0.25, 0.10, 1.05, goldMaterial);
      cylinder(0.18, 0.23, 0.19, 1.18);

      // Royal cross
      cylinder(0.035, 0.035, 0.36, 1.45, goldMaterial, 20);

      const crossBar = addMesh(
        new THREE.BoxGeometry(0.25, 0.055, 0.07),
        goldMaterial,
        1.48
      );

      sphere(0.055, 1.65, jewelMaterial);
    }

    // QUEEN
    else if (type === 'q') {
      lathe([
        [0.27, 0.34],
        [0.24, 0.43],
        [0.19, 0.56],
        [0.14, 0.76],
        [0.18, 0.85],
        [0.24, 0.95],
        [0.25, 1.00]
      ]);

      ring(0.24, 0.022, 0.47);
      ring(0.17, 0.022, 0.78);
      ring(0.25, 0.025, 0.99);

      cylinder(0.24, 0.25, 0.09, 1.05, goldMaterial);
      sphere(0.19, 1.17);

      // Queen crown points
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

    // ROOK
    else if (type === 'r') {
      lathe([
        [0.27, 0.34],
        [0.25, 0.43],
        [0.22, 0.51],
        [0.22, 0.90],
        [0.26, 0.98]
      ]);

      ring(0.23, 0.023, 0.50);
      ring(0.25, 0.025, 0.96);

      cylinder(0.29, 0.25, 0.10, 1.02, goldMaterial);
      cylinder(0.29, 0.29, 0.12, 1.13);

      // Castle battlements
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

    // BISHOP
    else if (type === 'b') {
      lathe([
        [0.27, 0.34],
        [0.24, 0.44],
        [0.18, 0.58],
        [0.14, 0.78],
        [0.18, 0.90],
        [0.22, 0.98]
      ]);

      ring(0.23, 0.022, 0.48);
      ring(0.17, 0.02, 0.83);

      sphere(0.19, 1.03);

      const mitre = addMesh(
        new THREE.ConeGeometry(0.19, 0.38, 32),
        material,
        1.29
      );

      // Bishop tip
      sphere(0.045, 1.49, goldMaterial);
    }

    // KNIGHT - sculpted horse profile
    else if (type === 'n') {
      lathe([
        [0.27, 0.34],
        [0.24, 0.44],
        [0.19, 0.58],
        [0.16, 0.76],
        [0.22, 0.88]
      ]);

      ring(0.23, 0.023, 0.48);

      // Horse silhouette using a curved 2D shape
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

      // Eye
      sphere(0.025, 1.22, goldMaterial, -0.12, -0.085);
    }

    // PAWN
    else if (type === 'p') {
      lathe([
        [0.25, 0.34],
        [0.22, 0.42],
        [0.17, 0.54],
        [0.13, 0.68],
        [0.16, 0.78]
      ]);

      ring(0.21, 0.018, 0.47);
      sphere(0.17, 0.94);
      ring(0.14, 0.015, 0.78, goldMaterial);
    }

    group.position.set(x, 0, z);
    group.userData.square = squareName;

    pieceGroup.add(group);
  }

  // UPDATE CHESSBOARD
  function updateBoard(board, selectedSquare, legalMoves) {
    pieceGroup.clear();

    board.forEach((row, rowIndex) => {
      row.forEach((piece, colIndex) => {
        if (!piece) return;

        const square = 'abcdefgh'[colIndex] + (8 - rowIndex);

        createPiece(
          piece.type,
          piece.color,
          colIndex - 3.5,
          rowIndex - 3.5,
          square
        );
      });
    });

    squares.forEach(square => {
      const name = square.userData.square;
      const isSelected = name === selectedSquare;
      const isPossible = legalMoves.some(move => move.to === name);

      square.material = isSelected
        ? selectedMaterial
        : isPossible
          ? possibleMaterial
          : ((Number(name[1]) + 'abcdefgh'.indexOf(name[0])) % 2 === 0
              ? lightMaterial
              : darkMaterial);
    });
  }

  // CLICK DETECTION
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  renderer.domElement.addEventListener('click', event => {
    const rect = renderer.domElement.getBoundingClientRect();

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(
      [...pieceGroup.children, ...boardGroup.children],
      true
    );

    if (hits.length) {
      let object = hits[0].object;

      while (object && !object.userData.square) {
        object = object.parent;
      }

      if (object?.userData.square) {
        onSquareClick(object.userData.square);
      }
    }
  });

  // ANIMATION
  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }

  animate();

  // RESPONSIVE RESIZING
  const resizeObserver = new ResizeObserver(() => {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });

  resizeObserver.observe(container);

  return { updateBoard };
}
