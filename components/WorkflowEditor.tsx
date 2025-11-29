import React, { useState, useRef, useEffect, useCallback } from 'react';
import { UploadedImage, OutputSettings } from '../types';
import { fileToBase64, generateEditedImage } from '../services/geminiService';

// --- TYPES ---
type NodeType = 'image_input' | 'prompt_input' | 'output_processor';

interface NodeData {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  width: number; // Added for resizing
  height: number; // Added for resizing
  title: string;
  content?: any; // Stores text, file info, or result url
  inputs: { id: string; label: string; type: string; multiple: boolean }[];
  outputs: { id: string; label: string; type: string }[];
}

interface Connection {
  id: string;
  sourceNodeId: string;
  sourceHandle: string;
  targetNodeId: string;
  targetHandle: string;
}

interface WorkflowEditorProps {
  apiKey: string;
  globalSettings: OutputSettings;
}

// --- COMPONENT ---
const WorkflowEditor: React.FC<WorkflowEditorProps> = ({ apiKey, globalSettings }) => {
  // State
  const [imageCount, setImageCount] = useState(1); // Track numbering
  
  // INITIAL NODES
  const [nodes, setNodes] = useState<NodeData[]>([
    {
      id: 'node_img_1',
      type: 'image_input',
      x: 50,
      y: 50,
      width: 280,
      height: 320,
      title: 'Input Image 1',
      content: { image: null as UploadedImage | null },
      inputs: [],
      outputs: [{ id: 'out_img', label: 'IMAGE', type: 'image' }]
    },
    {
      id: 'node_prompt_1',
      type: 'prompt_input',
      x: 50,
      y: 400,
      width: 280,
      height: 200,
      title: 'Prompt Text',
      content: { text: "Make it look like a cyberpunk city." },
      inputs: [],
      outputs: [{ id: 'out_text', label: 'STRING', type: 'text' }]
    },
    {
      id: 'node_out_1',
      type: 'output_processor',
      x: 500,
      y: 150,
      width: 350, // Slightly wider for better preview
      height: 500, // Taller for better preview
      title: 'Gemini Processor',
      content: { 
        status: 'idle', 
        resultUrl: null, 
        error: null,
        // Initialize with global settings or defaults
        settings: {
            model: 'pro',
            ratio: 'original',
            resolution: '1K'
        }
      },
      inputs: [
        { id: 'in_img', label: 'IMAGE', type: 'image', multiple: true },
        { id: 'in_text', label: 'PROMPT', type: 'text', multiple: false }
      ],
      outputs: [{ id: 'out_result', label: 'IMAGE', type: 'image' }] 
    }
  ]);

  // INITIAL CONNECTIONS (Pre-connected)
  const [connections, setConnections] = useState<Connection[]>([
    {
      id: 'conn_init_1',
      sourceNodeId: 'node_img_1',
      sourceHandle: 'out_img',
      targetNodeId: 'node_out_1',
      targetHandle: 'in_img'
    },
    {
      id: 'conn_init_2',
      sourceNodeId: 'node_prompt_1',
      sourceHandle: 'out_text',
      targetNodeId: 'node_out_1',
      targetHandle: 'in_text'
    }
  ]);
  
  // Viewport State
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  
  // Interaction State
  const [isDraggingNode, setIsDraggingNode] = useState<string | null>(null);
  const [isResizingNode, setIsResizingNode] = useState<string | null>(null); // NEW: Resizing state
  const [isConnecting, setIsConnecting] = useState<{ nodeId: string; handle: string; x: number; y: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const transformRef = useRef<HTMLDivElement>(null);
  const [forceUpdate, setForceUpdate] = useState(0); // Dummy state to force re-render for lines

  // Re-render lines when nodes move or zoom changes
  useEffect(() => {
    // This effect ensures lines update if DOM elements shift
  }, [nodes, pan, zoom]);

  // --- HELPERS ---
  const addImageNode = () => {
    const nextCount = imageCount + 1;
    setImageCount(nextCount);
    
    const id = `node_img_${Date.now()}`;
    // Spawn in center of view
    const centerX = (-pan.x + 100) / zoom;
    const centerY = (-pan.y + 100) / zoom;
    
    setNodes(prev => [...prev, {
      id,
      type: 'image_input',
      x: centerX, 
      y: centerY,
      width: 280,
      height: 320,
      title: `Input Image ${nextCount}`,
      content: { image: null },
      inputs: [],
      outputs: [{ id: 'out_img', label: 'IMAGE', type: 'image' }]
    }]);
  };

  const getAspectRatioStyle = (ratio: string | undefined): React.CSSProperties => {
    if (!ratio || ratio === 'original') return { width: '100%', height: '100%', objectFit: 'contain' };
    
    // Force exact aspect ratio container
    const ratioValue = ratio.replace(':', '/');
    return {
      width: '100%',
      aspectRatio: ratioValue,
      objectFit: 'cover' // Crop background as requested
    };
  };

  // --- INTERACTION HANDLERS ---
  const handleMouseDown = (e: React.MouseEvent) => {
    // Right Click (2) to Pan
    if (e.button === 2) {
      e.preventDefault();
      setIsPanning(true);
      setLastMousePos({ x: e.clientX, y: e.clientY });
      return;
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault(); // Disable browser context menu
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // Panning
    if (isPanning) {
      const dx = e.clientX - lastMousePos.x;
      const dy = e.clientY - lastMousePos.y;
      setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      setLastMousePos({ x: e.clientX, y: e.clientY });
      return;
    }

    // Dragging Node
    if (isDraggingNode) {
      const scale = zoom;
      const dx = (e.clientX - lastMousePos.x) / scale;
      const dy = (e.clientY - lastMousePos.y) / scale;
      
      setNodes(prev => prev.map(n => {
        if (n.id === isDraggingNode) {
          return { ...n, x: n.x + dx, y: n.y + dy };
        }
        return n;
      }));
      setLastMousePos({ x: e.clientX, y: e.clientY });
      return;
    }

    // Resizing Node
    if (isResizingNode) {
        const scale = zoom;
        const dx = (e.clientX - lastMousePos.x) / scale;
        const dy = (e.clientY - lastMousePos.y) / scale;

        setNodes(prev => prev.map(n => {
            if (n.id === isResizingNode) {
                return { 
                    ...n, 
                    width: Math.max(200, n.width + dx), // Min width 200
                    height: Math.max(150, n.height + dy) // Min height 150
                };
            }
            return n;
        }));
        setLastMousePos({ x: e.clientX, y: e.clientY });
        return;
    }

    // Dragging Connection Wire (Update visual line only)
    if (isConnecting) {
       if (transformRef.current) {
          const rect = transformRef.current.getBoundingClientRect();
          const mouseX = (e.clientX - rect.left) / zoom;
          const mouseY = (e.clientY - rect.top) / zoom;
          setIsConnecting(prev => prev ? { ...prev, x: mouseX, y: mouseY } : null);
       }
    }
  };

  const handleMouseUp = () => {
    setIsDraggingNode(null);
    setIsResizingNode(null);
    setIsConnecting(null);
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    // Zoom with Scroll Wheel
    const scaleSensitivity = 0.001;
    const delta = -e.deltaY * scaleSensitivity;
    const newZoom = Math.min(Math.max(zoom + delta, 0.1), 5);
    setZoom(newZoom);
  };

  // --- NODE HANDLERS ---
  const onNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (e.button !== 0) return; // Only Left Click
    setIsDraggingNode(nodeId);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const onResizeMouseDown = (e: React.MouseEvent, nodeId: string) => {
      e.stopPropagation();
      e.preventDefault();
      if (e.button !== 0) return;
      setIsResizingNode(nodeId);
      setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const onHandleMouseDown = (e: React.MouseEvent, nodeId: string, handleId: string, type: 'input' | 'output') => {
    e.stopPropagation();
    e.preventDefault(); // Prevent text selection
    if (e.button !== 0) return;

    if (type === 'output') {
        // Start a connection
        // Calculate start position relative to transform container
        if (transformRef.current) {
            const el = document.getElementById(`socket-${nodeId}-${handleId}-output`);
            if (el) {
                const rect = el.getBoundingClientRect();
                const containerRect = transformRef.current.getBoundingClientRect();
                const x = (rect.left - containerRect.left + rect.width / 2) / zoom;
                const y = (rect.top - containerRect.top + rect.height / 2) / zoom;
                
                setIsConnecting({
                    nodeId,
                    handle: handleId,
                    x, 
                    y
                });
            }
        }
    }
  };

  const onHandleMouseUp = (e: React.MouseEvent, targetNodeId: string, targetHandleId: string, type: 'input' | 'output', multiple: boolean) => {
    e.stopPropagation();
    if (isConnecting && type === 'input') {
      
      // Prevent connecting to self
      if (isConnecting.nodeId === targetNodeId) return;

      // Logic: If input is single, remove old connections
      if (!multiple) {
        setConnections(prev => prev.filter(c => !(c.targetNodeId === targetNodeId && c.targetHandle === targetHandleId)));
      }
      
      setConnections(prev => [
        ...prev,
        {
          id: `${isConnecting.nodeId}-${targetNodeId}-${Date.now()}`,
          sourceNodeId: isConnecting.nodeId,
          sourceHandle: isConnecting.handle,
          targetNodeId,
          targetHandle: targetHandleId
        }
      ]);
      setIsConnecting(null);
    }
  };

  // --- FILE & DATA HANDLERS ---
  const handleImageUpload = async (nodeId: string, file: File) => {
    try {
      const base64 = await fileToBase64(file);
      const imageObj: UploadedImage = {
        file,
        previewUrl: URL.createObjectURL(file),
        base64,
        mimeType: file.type
      };
      setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, content: { ...n.content, image: imageObj } } : n));
      // Force visual update for lines in case size changed
      setTimeout(() => setForceUpdate(prev => prev + 1), 100);
    } catch (e) {
      console.error(e);
    }
  };

  const updateNodeContent = (nodeId: string, key: string, value: any) => {
    setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, content: { ...n.content, [key]: value } } : n));
  };

  const updateNodeSettings = (nodeId: string, settingKey: keyof OutputSettings, value: any) => {
    setNodes(prev => prev.map(n => {
        if (n.id === nodeId) {
            return {
                ...n,
                content: {
                    ...n.content,
                    settings: {
                        ...n.content.settings,
                        [settingKey]: value
                    }
                }
            };
        }
        return n;
    }));
  };

  const removeNode = (id: string) => {
    setNodes(prev => prev.filter(n => n.id !== id));
    setConnections(prev => prev.filter(c => c.sourceNodeId !== id && c.targetNodeId !== id));
  };

  const deleteConnection = (id: string) => {
    setConnections(prev => prev.filter(c => c.id !== id));
  };

  // --- EXECUTION LOGIC ---
  const runProcessor = async (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    updateNodeContent(nodeId, 'status', 'processing');
    updateNodeContent(nodeId, 'error', null);

    try {
      // 1. Gather Inputs via Connections
      const inputConnections = connections.filter(c => c.targetNodeId === nodeId);
      
      // Gather Images
      const imageConnections = inputConnections.filter(c => c.targetHandle === 'in_img');
      const sourceImages: UploadedImage[] = [];
      
      imageConnections.forEach(conn => {
        const sourceNode = nodes.find(n => n.id === conn.sourceNodeId);
        if (sourceNode && sourceNode.content.image) {
          sourceImages.push(sourceNode.content.image);
        } else if (sourceNode && sourceNode.type === 'output_processor' && sourceNode.content.resultUrl) {
             // Allow chaining (Advanced feature for later)
        }
      });

      // Gather Prompt
      const promptConnection = inputConnections.find(c => c.targetHandle === 'in_text');
      let promptText = '';
      if (promptConnection) {
        const sourceNode = nodes.find(n => n.id === promptConnection.sourceNodeId);
        if (sourceNode) promptText = sourceNode.content.text || '';
      }

      if (sourceImages.length === 0) throw new Error("No images connected.");
      if (!promptText.trim()) throw new Error("No prompt connected.");

      // 2. Call API
      // Use settings from the node itself
      const settings = node.content.settings || globalSettings;

      const result = await generateEditedImage(apiKey, sourceImages, promptText, settings);
      
      updateNodeContent(nodeId, 'status', 'success');
      updateNodeContent(nodeId, 'resultUrl', result);

    } catch (e: any) {
      console.error(e);
      updateNodeContent(nodeId, 'status', 'error');
      updateNodeContent(nodeId, 'error', e.message);
    }
  };

  // --- RENDER HELPERS ---
  const getSocketPosition = (nodeId: string, handleId: string, type: 'input' | 'output') => {
    if (!transformRef.current) return { x: 0, y: 0 };
    
    const elementId = `socket-${nodeId}-${handleId}-${type}`;
    const el = document.getElementById(elementId);
    
    if (!el) {
        const node = nodes.find(n => n.id === nodeId);
        if (node) return { x: node.x, y: node.y };
        return { x: 0, y: 0 };
    }

    const rect = el.getBoundingClientRect();
    const containerRect = transformRef.current.getBoundingClientRect();
    
    return {
        x: (rect.left - containerRect.left + rect.width / 2) / zoom,
        y: (rect.top - containerRect.top + rect.height / 2) / zoom
    };
  };

  const getCurve = (x1: number, y1: number, x2: number, y2: number) => {
    const dist = Math.abs(x2 - x1);
    const controlOffset = Math.max(dist * 0.5, 50); 
    return `M ${x1} ${y1} C ${x1 + controlOffset} ${y1} ${x2 - controlOffset} ${y2} ${x2} ${y2}`;
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full bg-[#1a1a1a] overflow-hidden select-none cursor-default"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      onContextMenu={handleContextMenu}
    >
      {/* Background Grid */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          backgroundImage: 'linear-gradient(to right, #444 1px, transparent 1px), linear-gradient(to bottom, #444 1px, transparent 1px)'
        }}
      />

      {/* Controls Overlay */}
      <div className="absolute top-4 left-4 z-50 flex flex-col gap-2">
         <div className="bg-slate-800/80 backdrop-blur p-3 rounded-lg border border-slate-700 shadow-xl text-xs text-slate-300">
           <p><span className="text-orange-400 font-bold">Right Click</span> to Pan</p>
           <p><span className="text-orange-400 font-bold">Scroll</span> to Zoom</p>
           <p><span className="text-orange-400 font-bold">Corner Drag</span> to Resize</p>
         </div>
         <button 
          onClick={addImageNode}
          className="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg font-bold flex items-center gap-2 transition-colors border border-orange-400"
         >
           <span className="text-lg font-bold">+</span> Add Image Node
         </button>
      </div>

      {/* Transform Container (The World) */}
      <div 
        ref={transformRef}
        className="absolute top-0 left-0 w-full h-full origin-top-left"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
      >
        
        {/* SVG Layer for Wires */}
        <svg className="absolute top-0 left-0 overflow-visible pointer-events-none" style={{ width: '100%', height: '100%', zIndex: 0 }}>
          {connections.map(conn => {
            const start = getSocketPosition(conn.sourceNodeId, conn.sourceHandle, 'output');
            const end = getSocketPosition(conn.targetNodeId, conn.targetHandle, 'input');
            return (
              <g key={conn.id} className="pointer-events-auto group" onClick={(e) => { e.stopPropagation(); if(e.shiftKey) deleteConnection(conn.id); }}>
                <path 
                  d={getCurve(start.x, start.y, end.x, end.y)} 
                  stroke="#000" 
                  strokeWidth="6" 
                  fill="none"
                  opacity="0.5"
                />
                <path 
                  d={getCurve(start.x, start.y, end.x, end.y)} 
                  stroke={conn.targetHandle === 'in_img' ? '#f97316' : '#3b82f6'} 
                  strokeWidth="3" 
                  fill="none"
                  className="cursor-pointer hover:stroke-white transition-colors"
                />
              </g>
            );
          })}
          
          {/* Dragging Line */}
          {isConnecting && isConnecting.nodeId && (
             (() => {
                 const start = getSocketPosition(isConnecting.nodeId, isConnecting.handle, 'output');
                 return (
                    <path 
                    d={getCurve(start.x, start.y, isConnecting.x, isConnecting.y)} 
                    stroke="#fff" 
                    strokeWidth="2" 
                    strokeDasharray="5,5"
                    fill="none"
                    />
                 );
             })()
          )}
        </svg>

        {/* Nodes Layer */}
        {nodes.map(node => (
          <div
            key={node.id}
            className="absolute rounded-lg bg-[#222] border border-[#444] shadow-[0_10px_20px_rgba(0,0,0,0.5)] flex flex-col z-10 group/node"
            style={{ 
                transform: `translate(${node.x}px, ${node.y}px)`,
                width: node.width,
                height: node.height
            }}
          >
            {/* Header */}
            <div 
              className={`h-8 px-3 flex-shrink-0 flex items-center justify-between rounded-t-lg cursor-grab active:cursor-grabbing border-b border-white/10
                ${node.type === 'output_processor' ? 'bg-purple-900/80' : ''}
                ${node.type === 'image_input' ? 'bg-orange-900/80' : ''}
                ${node.type === 'prompt_input' ? 'bg-blue-900/80' : ''}
                ${!['output_processor','image_input','prompt_input'].includes(node.type) ? 'bg-slate-800' : ''}
              `}
              onMouseDown={(e) => onNodeMouseDown(e, node.id)}
              onDoubleClick={() => removeNode(node.id)}
            >
              <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider truncate select-none pointer-events-none">{node.title}</span>
              <div className="w-2 h-2 rounded-full bg-white/20" />
            </div>

            {/* Body */}
            <div className="p-3 flex flex-col gap-3 relative flex-grow overflow-hidden">
              
              {/* Input Sockets (Left) */}
              {node.inputs.map((input, idx) => (
                <div key={input.id} className="absolute left-0 flex items-center z-50" style={{ top: `${45 + idx * 30}px`, transform: 'translateX(-50%)' }}>
                  <div 
                    id={`socket-${node.id}-${input.id}-input`}
                    className={`w-4 h-4 rounded-full border-2 border-[#222] hover:scale-125 transition-transform cursor-crosshair
                      ${connections.some(c => c.targetNodeId === node.id && c.targetHandle === input.id) ? 'bg-white' : 'bg-[#555] hover:bg-white'}
                    `}
                    onMouseUp={(e) => onHandleMouseUp(e, node.id, input.id, 'input', input.multiple)}
                    title={input.label}
                  />
                   <span className="text-[10px] text-slate-400 ml-3 uppercase font-semibold pointer-events-none absolute left-2 whitespace-nowrap bg-black/50 px-1 rounded">{input.label}</span>
                </div>
              ))}

              {/* Output Sockets (Right) */}
              {node.outputs.map((output, idx) => (
                <div key={output.id} className="absolute right-0 flex items-center justify-end z-50" style={{ top: `${45 + idx * 30}px`, transform: 'translateX(50%)' }}>
                   <span className="text-[10px] text-slate-400 mr-3 uppercase font-semibold pointer-events-none absolute right-2 whitespace-nowrap bg-black/50 px-1 rounded">{output.label}</span>
                   <div 
                    id={`socket-${node.id}-${output.id}-output`}
                    className="w-4 h-4 rounded-full border-2 border-[#222] bg-[#555] hover:bg-white hover:scale-125 transition-transform cursor-crosshair"
                    onMouseDown={(e) => onHandleMouseDown(e, node.id, output.id, 'output')}
                    title={output.label}
                  />
                </div>
              ))}

              {/* Node Specific Content */}
              <div className="h-full overflow-y-auto custom-scrollbar px-1">
                
                {node.type === 'image_input' && (
                  <div className="flex flex-col gap-2 items-center justify-center h-full min-h-[100px]">
                     {node.content.image ? (
                       <div className="relative group w-full h-full bg-black rounded overflow-hidden border border-slate-700 flex-grow">
                         <img src={node.content.image.previewUrl} className="w-full h-full object-contain" alt="" />
                         <button 
                           onClick={() => updateNodeContent(node.id, 'image', null)}
                           className="absolute top-1 right-1 bg-red-500 text-white text-xs p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-600"
                         >✕</button>
                       </div>
                     ) : (
                       <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full min-h-[120px] bg-black/30 border border-dashed border-slate-600 rounded hover:bg-slate-800 hover:border-orange-500 transition-all">
                         <span className="text-2xl text-slate-500 mb-1">+</span>
                         <span className="text-[10px] text-slate-400 uppercase font-bold">Upload Image</span>
                         <input type="file" className="hidden" accept="image/*" onChange={(e) => {
                           if(e.target.files?.[0]) handleImageUpload(node.id, e.target.files[0]);
                         }} />
                       </label>
                     )}
                  </div>
                )}

                {node.type === 'prompt_input' && (
                  <textarea 
                    className="w-full h-full min-h-[100px] bg-black/30 border border-slate-700 rounded p-2 text-xs text-slate-300 resize-none outline-none focus:border-blue-500 transition-colors placeholder-slate-600 font-mono"
                    placeholder="Enter prompt..."
                    value={node.content.text}
                    onChange={(e) => updateNodeContent(node.id, 'text', e.target.value)}
                    onMouseDown={(e) => e.stopPropagation()} 
                  />
                )}

                {node.type === 'output_processor' && (
                  <div className="flex flex-col gap-2 h-full"> 
                    {/* Settings Block */}
                    <div className="bg-black/20 p-2 rounded border border-slate-800 space-y-2">
                        
                        {/* Model Select */}
                        <div className="flex justify-between items-center gap-2">
                           <label className="text-[9px] text-slate-400 uppercase font-bold flex-shrink-0">Model</label>
                           <select 
                             className="bg-slate-800 text-[10px] text-white border border-slate-600 rounded px-1 py-0.5 w-full"
                             value={node.content.settings?.model || 'flash'}
                             onChange={(e) => updateNodeSettings(node.id, 'model', e.target.value)}
                             onMouseDown={(e) => e.stopPropagation()}
                           >
                               <option value="flash">Flash (Fast)</option>
                               <option value="pro">Pro (HD)</option>
                           </select>
                        </div>

                        {/* Ratio Select */}
                        <div className="flex justify-between items-center gap-2">
                           <label className="text-[9px] text-slate-400 uppercase font-bold flex-shrink-0">Ratio</label>
                           <select 
                             className="bg-slate-800 text-[10px] text-white border border-slate-600 rounded px-1 py-0.5 w-full"
                             value={node.content.settings?.ratio || 'original'}
                             onChange={(e) => updateNodeSettings(node.id, 'ratio', e.target.value)}
                             onMouseDown={(e) => e.stopPropagation()}
                           >
                               <option value="original">Original</option>
                               <option value="1:1">1:1 (Square)</option>
                               <option value="16:9">16:9 (Wide)</option>
                               <option value="9:16">9:16 (Vert)</option>
                               <option value="4:3">4:3 (Photo)</option>
                               <option value="3:4">3:4 (Portrait)</option>
                           </select>
                        </div>

                         {/* Resolution Select (Only for Pro) */}
                         {node.content.settings?.model === 'pro' && (
                            <div className="flex justify-between items-center gap-2 animate-fade-in">
                                <label className="text-[9px] text-purple-400 uppercase font-bold flex-shrink-0">Res</label>
                                <select 
                                    className="bg-slate-800 text-[10px] text-purple-200 border border-purple-900 rounded px-1 py-0.5 w-full"
                                    value={node.content.settings?.resolution || '1K'}
                                    onChange={(e) => updateNodeSettings(node.id, 'resolution', e.target.value)}
                                    onMouseDown={(e) => e.stopPropagation()}
                                >
                                    <option value="1K">1K</option>
                                    <option value="2K">2K</option>
                                    <option value="4K">4K (Ultra)</option>
                                </select>
                            </div>
                         )}
                    </div>

                     <button 
                      onClick={() => runProcessor(node.id)}
                      disabled={node.content.status === 'processing'}
                      className={`w-full py-2 rounded text-[10px] font-bold uppercase tracking-wider shadow-lg flex-shrink-0
                        ${node.content.status === 'processing' 
                           ? 'bg-slate-700 text-slate-500 cursor-not-allowed animate-pulse' 
                           : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-500 hover:to-blue-500'}
                      `}
                     >
                       {node.content.status === 'processing' ? 'Generating...' : 'Execute Node'}
                     </button>
                     
                     {node.content.error && (
                       <div className="text-[10px] text-red-300 bg-red-900/20 p-2 rounded border border-red-900/50 flex-shrink-0">{node.content.error}</div>
                     )}
                     
                     {node.content.resultUrl && (
                       <div className="mt-2 animate-fade-in flex-grow flex flex-col min-h-0">
                         <div className="w-full bg-black rounded overflow-hidden border border-slate-700 mb-2 flex-grow relative flex items-center justify-center">
                             {/* Result Container with Forced Aspect Ratio */}
                             <div 
                                style={getAspectRatioStyle(node.content.settings?.ratio)}
                                className="relative shadow-2xl"
                             >
                                <img 
                                  src={node.content.resultUrl} 
                                  className="w-full h-full" 
                                  style={{ 
                                    objectFit: node.content.settings?.ratio && node.content.settings.ratio !== 'original' ? 'cover' : 'contain' 
                                  }}
                                  alt="Result"
                                />
                             </div>
                         </div>
                         <a 
                           href={node.content.resultUrl} 
                           download={`workflow_result_${Date.now()}.png`} 
                           className="block w-full py-1 text-center text-[10px] bg-green-700 text-white rounded hover:bg-green-600 font-bold uppercase flex-shrink-0"
                         >
                           Save Image
                         </a>
                       </div>
                     )}
                  </div>
                )}
              </div>

              {/* Resize Handle */}
              <div 
                className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-20 flex items-end justify-end p-[2px]"
                onMouseDown={(e) => onResizeMouseDown(e, node.id)}
              >
                 <div className="w-0 h-0 border-b-[6px] border-r-[6px] border-transparent border-b-slate-400 border-r-slate-400 opacity-50 group-hover/node:opacity-100" />
              </div>

            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkflowEditor;