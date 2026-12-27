// Only the parts of three.js the figurine uses. `npm run vendor` turns this into assets/vendor/three/three.subset.min.js
export {
  Scene, Group, Mesh, PerspectiveCamera, WebGLRenderer,
  BufferGeometry, BufferAttribute, CylinderGeometry, LatheGeometry, TorusGeometry, ExtrudeGeometry,
  CatmullRomCurve3, Shape, Vector2, Vector3, Matrix4, Color,
  MeshStandardMaterial, HemisphereLight, DirectionalLight,
  PCFShadowMap, NeutralToneMapping
} from 'three';
