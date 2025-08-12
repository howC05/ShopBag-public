// ModelViewer.jsx (Updated to fix text narrowing issues)
import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Canvas, useFrame, useThree, useLoader } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import './ModelViewer.css';

const useDebounce = (callback, delay) => {
  const debounceRef = useRef();
  return useCallback((...args) => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => callback(...args), delay);
  }, [callback, delay]);
};

const ToteBagSceneLighting = () => (
  <>
    <ambientLight intensity={0.8} />
    <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
    <hemisphereLight intensity={0.5} />
  </>
);

const SceneLighting = () => (
  <>
    <ambientLight intensity={0.8} />
    {/* Top and bottom, front, right, left */}
    <directionalLight position={[0, 10, 10]} intensity={0.8} />      {/* Top Front */}
    <directionalLight position={[10, 10, 10]} intensity={0.8} />     {/* Top Right */}
    <directionalLight position={[-10, 10, 10]} intensity={0.8} />    {/* Top Left */}
    <directionalLight position={[0, -10, 10]} intensity={0.8} />     {/* Bottom Front */}
    <directionalLight position={[10, -10, 10]} intensity={0.8} />    {/* Bottom Right */}
    <directionalLight position={[-10, -10, 10]} intensity={0.8} />   {/* Bottom Left */}
    {/* Optionally keep some fill lights */}
    <directionalLight position={[0, 10, -5]} intensity={0.7} />
    <directionalLight position={[0, 0, -10]} intensity={0.5} />
    <hemisphereLight intensity={0.5} />
  </>
);

const SurfaceDecoration = ({ material, position, rotation = [0, 0, 0], scale = [1, 1, 1], decorationId }) => {
  const meshRef = useRef();
  const texture = useLoader(THREE.TextureLoader, material?.image);
  
  useEffect(() => {
    if (meshRef.current && texture) {
      // Ensure the decoration renders on top of base materials
      meshRef.current.renderOrder = 1;
      meshRef.current.material.depthWrite = false;
      // Store decoration ID for click detection
      meshRef.current.userData.decorationId = decorationId;
    }
  }, [texture, decorationId]);

  if (!texture) return null;

  return (
    <mesh 
      ref={meshRef}
      position={position} 
      rotation={rotation}
      scale={scale}
      renderOrder={1}
    >
      <planeGeometry args={[0.5, 0.5]} />
      <meshStandardMaterial
        map={texture}
        transparent={true}
        opacity={1}
        side={THREE.DoubleSide}
        depthWrite={false}
        depthTest={true}
        alphaTest={0.1}
      />
    </mesh>
  );
};

const TextDecoration = ({ text, position, rotation = [0, 0, 0], scale = [1, 1, 1], color = '#000000', fontSize = 64 }) => {
  const meshRef = useRef();
  const canvasRef = useRef(document.createElement('canvas'));
  const textureRef = useRef(null);
  const [geometry, setGeometry] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Set font *before* measuring text
    ctx.font = `${fontSize}px Arial`;
    
    // Measure text width
    const textMetrics = ctx.measureText(text);
    const actualTextWidth = textMetrics.width;
    
    // Set canvas size based on measured text width and font size
    const padding = fontSize * 0.3; // Slightly more padding
    canvas.width = actualTextWidth + padding; 
    canvas.height = fontSize * 1.5;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Configure text style again after clearRect
    ctx.font = `${fontSize}px Arial`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Draw text
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    // Create texture from canvas
    if (textureRef.current) textureRef.current.dispose();
    const texture = new THREE.CanvasTexture(canvas);
    textureRef.current = texture;

    // Calculate plane geometry size to match text aspect ratio
    const aspectRatio = canvas.width / canvas.height;
    const baseHeight = 0.5; // Reference height for the plane geometry
    const newWidth = baseHeight * aspectRatio;
    
    // Create new geometry with correct aspect ratio
    if (geometry) geometry.dispose();
    const newGeometry = new THREE.PlaneGeometry(newWidth, baseHeight);
    setGeometry(newGeometry);

  }, [text, color, fontSize, geometry]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (geometry) geometry.dispose();
      if (textureRef.current) textureRef.current.dispose();
    };
  }, [geometry]);

  if (!geometry || !textureRef.current) return null;

  return (
    <mesh 
      ref={meshRef}
      position={position} 
      rotation={rotation}
      scale={scale}
      renderOrder={1}
    >
      <primitive object={geometry} />
      <meshStandardMaterial
        map={textureRef.current}
        transparent={true}
        opacity={1}
        side={THREE.DoubleSide}
        depthWrite={false}
        depthTest={true}
        alphaTest={0.1}
      />
    </mesh>
  );
};

// Helper function to create properly sized text canvas
const createTextCanvas = (text, fontSize, color) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  // Set font *before* measuring text
  ctx.font = `${fontSize}px Arial`;
  
  // Measure text width
  const textMetrics = ctx.measureText(text);
  const actualTextWidth = textMetrics.width;
  
  // Set canvas size based on measured text width and font size
  const padding = fontSize * 0.3;
  canvas.width = actualTextWidth + padding;
  canvas.height = fontSize * 1.5;
  
  // Clear canvas after setting size
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Configure text style again after clearRect
  ctx.font = `${fontSize}px Arial`;
  ctx.fillStyle = color || '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Draw text
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  
  return canvas;
};

const ToteBag = ({ 
  materialColor, 
  textureImage, 
  selectedMaterials, 
  materialDetails, 
  decorationPositions,
  onDecorationPositionChange
}) => {
  const group = useRef();
  const bagMeshRef = useRef();
  const rotationSpeed = useRef(0.005);
  const { scene } = useGLTF('/models/tote_bag.glb');
  const clonedScene = useMemo(() => scene?.clone(), [scene]);
  const [baseTexture, setBaseTexture] = useState(null);
  const [combinedTexture, setCombinedTexture] = useState(null);
  const [bagGeometry, setBagGeometry] = useState(null);
  const textureRef = useRef(null);
  const raycaster = useRef(new THREE.Raycaster());
  const mouse = useRef(new THREE.Vector2());
  const { camera, gl } = useThree();
  const [isDragging, setIsDragging] = useState(false);
  const [draggedDecoration, setDraggedDecoration] = useState(null);
  const canvasRef = useRef(document.createElement('canvas'));
  const ctxRef = useRef(null);
  const [decorationRotations, setDecorationRotations] = useState({});
  const [isRotating, setIsRotating] = useState(false);
  const startRotationRef = useRef(null);

  // Load and setup base texture
  useEffect(() => {
    if (textureRef.current) textureRef.current.dispose();
    if (!textureImage) {
      setBaseTexture(null);
      return;
    }

    const loader = new THREE.TextureLoader();
    loader.load(
      textureImage,
      (loadedTexture) => {
        loadedTexture.wrapS = THREE.RepeatWrapping;
        loadedTexture.wrapT = THREE.RepeatWrapping;
        loadedTexture.flipY = false;
        textureRef.current = loadedTexture;
        setBaseTexture(loadedTexture);
      },
      undefined,
      (err) => {
        console.error('Error loading texture:', err);
        setBaseTexture(null);
      }
    );
    return () => textureRef.current?.dispose();
  }, [textureImage]);

  // Create combined texture with decorations and text
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctxRef.current = ctx;

    const textureSize = baseTexture?.image?.width || 1024;
    canvas.width = textureSize;
    canvas.height = textureSize;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (baseTexture?.image) {
      ctx.drawImage(baseTexture.image, 0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = materialColor || '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const decorationsWithPositions = selectedMaterials
      .filter(id => materialDetails[id]?.type === 'decoration' || materialDetails[id]?.type === 'text')
      .map(id => ({
        id,
        material: materialDetails[id],
        position: decorationPositions[id] || [0, 0, 0.01],
        rotation: decorationRotations[id] || 0
      }));

    Promise.all(
      decorationsWithPositions.map(({ material, position, rotation, id }) => {
        return new Promise((resolve) => {
          if (material?.type === 'text') {
            // Handle text decoration with improved sizing
            const fontSize = material.fontSize || 32;
            const textCanvas = createTextCanvas(material.text, fontSize, material.color);

            const uvX = ((position[0] + 1) / 2) * canvas.width;
            const uvY = (1 - ((position[1] + 1) / 2)) * canvas.height;
            
            // Calculate drawing dimensions while maintaining aspect ratio
            const textAspectRatio = textCanvas.width / textCanvas.height;
            
            // Base the size on the shorter dimension to prevent overflow
            const maxSize = Math.min(canvas.width, canvas.height) * 0.4; // 40% of the smaller dimension
            
            let drawingWidth, drawingHeight;
            
            if (textAspectRatio > 1) {
              // Text is wider than it is tall
              drawingWidth = maxSize;
              drawingHeight = maxSize / textAspectRatio;
            } else {
              // Text is taller than it is wide
              drawingHeight = maxSize;
              drawingWidth = maxSize * textAspectRatio;
            }
            
            ctx.save();
            ctx.translate(uvX, uvY);
            ctx.rotate(rotation || 0);
            ctx.drawImage(
              textCanvas,
              -drawingWidth/2 + 10,
              -drawingHeight/2 + 10,
              drawingWidth,
              drawingHeight
            );
            ctx.restore();
            resolve();
          } else if (material?.image) {
            // Handle image decoration
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.onload = () => {
              const uvX = ((position[0] + 1) / 2) * canvas.width;
              const uvY = (1 - ((position[1] + 1) / 2)) * canvas.height;
              
              const decorationSize = canvas.width * 0.4;
              
              ctx.save();
              ctx.translate(uvX, uvY);
              ctx.rotate(rotation || 0);
              ctx.drawImage(
                img,
                -decorationSize/2,
                -decorationSize/2,
                decorationSize,
                decorationSize
              );
              ctx.restore();
              resolve();
            };
            img.src = material.image;
          } else {
            resolve();
          }
        });
      })
    ).then(() => {
      const newTexture = new THREE.CanvasTexture(canvas);
      newTexture.wrapS = THREE.RepeatWrapping;
      newTexture.wrapT = THREE.RepeatWrapping;
      newTexture.flipY = true;
      setCombinedTexture(newTexture);
    });
  }, [baseTexture, selectedMaterials, materialDetails, decorationPositions, materialColor, decorationRotations]);

  // Setup bag mesh and materials
  useEffect(() => {
    if (!clonedScene || !combinedTexture) return;
  
    let foundBagMesh = null;
  
    clonedScene.traverse((child) => {
      if (child.isMesh) {
        if (!foundBagMesh) {
          foundBagMesh = child;
          setBagGeometry(child.geometry);
        }
  
        const material = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          roughness: 0.3,
          metalness: 0.05,
          map: combinedTexture,
        });
  
        child.material?.dispose();
        child.material = material;
        child.material.needsUpdate = true;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  
    bagMeshRef.current = foundBagMesh;
  }, [clonedScene, combinedTexture]);
  

  // Animation frame
  useFrame(() => {
    if (group.current && !isDragging) {
      group.current.rotation.y += rotationSpeed.current;
    }
  });

  if (!clonedScene) {
    return (
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="gray" />
      </mesh>
    );
  }

  return (
    <group ref={group} scale={1} position={[0, -3.5, 0]}>
      <primitive object={clonedScene} />
    </group>
  );
};

const LoadingFallback = () => (
  <mesh>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color="lightblue" />
  </mesh>
);

const BagModel = ({ 
  category, 
  materialColor, 
  textureImage, 
  selectedMaterials, 
  materialDetails,
  decorationPositions,
  onDecorationPositionChange
}) => (
  <React.Suspense fallback={<LoadingFallback />}>
    <ToteBag
      category={category}
      materialColor={materialColor}
      textureImage={textureImage}
      selectedMaterials={selectedMaterials}
      materialDetails={materialDetails}
      decorationPositions={decorationPositions}
      onDecorationPositionChange={onDecorationPositionChange}
    />
  </React.Suspense>
);

const LeatherPurse = () => {
  const group = useRef();
  const rotationSpeed = useRef(0.005);
  const { scene } = useGLTF('/models/leather_purse.glb');
  const clonedScene = useMemo(() => scene?.clone(), [scene]);

  // Setup purse mesh and shadows, but do NOT override materials
  useEffect(() => {
    if (!clonedScene) return;
  
    clonedScene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        // Do NOT override child.material
      }
    });
  }, [clonedScene]);

  // Animation frame
  useFrame(() => {
    if (group.current) {
      group.current.rotation.y += rotationSpeed.current;
    }
  });

  if (!clonedScene) {
    return (
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="gray" />
      </mesh>
    );
  }

  return (
    <group ref={group} scale={[0.1, 0.1, 0.1]} position={[0, -3.5, 0]}>
      <primitive object={clonedScene} />
    </group>
  );
};

const BalmainBag = () => {
  const group = useRef();
  const rotationSpeed = useRef(0.005);
  const { scene } = useGLTF('/models/balmain_bag.glb');
  const clonedScene = useMemo(() => scene?.clone(), [scene]);

  // Setup bag mesh and shadows, but do NOT override materials
  useEffect(() => {
    if (!clonedScene) return;
  
    clonedScene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        // Do NOT override child.material
      }
    });
  }, [clonedScene]);

  // Animation frame
  useFrame(() => {
    if (group.current) {
      group.current.rotation.y += rotationSpeed.current;
    }
  });

  if (!clonedScene) {
    return (
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="gray" />
      </mesh>
    );
  }

  return (
    <group ref={group} scale={[15, 15, 15]} position={[0, -4, 0]}>
      <primitive object={clonedScene} />
    </group>
  );
};

const ModelViewer = ({ 
  product, 
  materialColor, 
  textureImage, 
  selectedMaterials, 
  materialDetails,
  decorationPositions,
  onDecorationPositionChange
}) => {
  const [canvasKey, setCanvasKey] = useState(0);
  const [isContextLost, setIsContextLost] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);

  const debouncedRecreateCanvas = useDebounce(() => {
    setCanvasKey(k => k + 1);
    setIsContextLost(false);
  }, 2000);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) setWebglSupported(false);
    } catch (e) {
      setWebglSupported(false);
    }
  }, []);

  useEffect(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    const handleLoss = (e) => {
      e.preventDefault();
      setIsContextLost(true);
      debouncedRecreateCanvas();
    };

    canvas.addEventListener('webglcontextlost', handleLoss);
    return () => canvas.removeEventListener('webglcontextlost', handleLoss);
  }, [debouncedRecreateCanvas]);

  // For product ID 1 (tote bag), show 3D model with recovery option if needed
  if (product?.id === 1) {
    if (!webglSupported || isContextLost) {
      return (
        <div className="product-details-image">
          <p>3D viewer unavailable. Click to reload.</p>
          <button onClick={() => setCanvasKey(k => k + 1)}>Recover Viewer</button>
          <img src={product?.image} alt={product?.name} />
        </div>
      );
    }

    return (
      <div className="model-viewer-container">
        <Canvas
          key={canvasKey}
          camera={{ position: [0, 0, 5], fov: 45 }}
          shadows
        >
          <ToteBagSceneLighting />
          <BagModel
            category={product?.category}
            materialColor={materialColor}
            textureImage={textureImage}
            selectedMaterials={selectedMaterials}
            materialDetails={materialDetails}
            decorationPositions={decorationPositions}
            onDecorationPositionChange={onDecorationPositionChange}
          />
          <OrbitControls
            enableZoom
            enablePan
            autoRotateSpeed={1}
          />
        </Canvas>
      </div>
    );
  }

  // For product ID 2 (leather purse), show the leather purse model
  if (product?.id === 2) {
    if (!webglSupported || isContextLost) {
      return (
        <div className="product-details-image">
          <p>3D viewer unavailable. Click to reload.</p>
          <button onClick={() => setCanvasKey(k => k + 1)}>Recover Viewer</button>
          <img src={product?.image} alt={product?.name} />
        </div>
      );
    }

    return (
      <div className="model-viewer-container">
        <Canvas
          key={canvasKey}
          camera={{ position: [0, 0, 100], fov: 45 }}
          shadows
        >
          <SceneLighting />
          <LeatherPurse />
          <OrbitControls
            enableZoom
            enablePan
            autoRotateSpeed={1}
          />
        </Canvas>
      </div>
    );
  }

  // For product ID 3 (balmain bag), show the balmain bag model
  if (product?.id === 3) {
    if (!webglSupported || isContextLost) {
      return (
        <div className="product-details-image">
          <p>3D viewer unavailable. Click to reload.</p>
          <button onClick={() => setCanvasKey(k => k + 1)}>Recover Viewer</button>
          <img src={product?.image} alt={product?.name} />
        </div>
      );
    }

    return (
      <div className="model-viewer-container">
        <Canvas
          key={canvasKey}
          camera={{ position: [0, 0, 10], fov: 45 }}
          shadows
        >
          <SceneLighting />
          <BalmainBag />
          <OrbitControls
            enableZoom
            enablePan
            autoRotateSpeed={1}
          />
        </Canvas>
      </div>
    );
  }

  // For all other products, just show the product image
  return (
    <div className="product-details-image">
      <img src={product?.image} alt={product?.name} />
    </div>
  );
};

useGLTF.preload('/models/tote_bag.glb');
useGLTF.preload('/models/leather_purse.glb');
useGLTF.preload('/models/balmain_bag.glb');
export default ModelViewer;