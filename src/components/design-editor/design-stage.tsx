"use client";

import { useEffect, useRef } from "react";
import Konva from "konva";
import { Stage, Layer, Image as KonvaImage, Text, Transformer } from "react-konva";
import useImage from "use-image";
import type { DesignLayer } from "@/lib/design";
import { STAGE_HEIGHT, STAGE_WIDTH } from "@/lib/design";
import type { GarmentView } from "@/lib/constants";

interface DesignStageProps {
  view: GarmentView;
  layers: DesignLayer[];
  displayWidth: number;
  selectedId: string | null;
  interactive: boolean;
  visible: boolean;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<DesignLayer>) => void;
  onRegister: (view: GarmentView, stage: Konva.Stage | null) => void;
}

export function DesignStage({
  view,
  layers,
  displayWidth,
  selectedId,
  interactive,
  visible,
  onSelect,
  onChange,
  onRegister,
}: DesignStageProps) {
  const layerRef = useRef<Konva.Layer>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const scale = displayWidth > 0 ? displayWidth / STAGE_WIDTH : 1;
  const height = displayWidth * (STAGE_HEIGHT / STAGE_WIDTH);

  useEffect(() => {
    if (!interactive || !trRef.current || !layerRef.current) return;
    const node = selectedId ? layerRef.current.findOne(`#${selectedId}`) : null;
    trRef.current.nodes(node ? [node] : []);
    trRef.current.getLayer()?.batchDraw();
  }, [interactive, selectedId, layers]);

  function handleDragEnd(id: string, node: Konva.Node) {
    onChange(id, { x: Math.round(node.x()), y: Math.round(node.y()) });
  }

  function handleTransformEnd(id: string, node: Konva.Node, type: DesignLayer["type"]) {
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    const width = Math.max(16, node.width() * scaleX);
    const base = {
      x: Math.round(node.x()),
      y: Math.round(node.y()),
      width: Math.round(width),
      rotation: Math.round(node.rotation() * 10) / 10,
      scaleX: 1,
      scaleY: 1,
    };
    if (type === "text") {
      const textNode = node as Konva.Text;
      onChange(id, { ...base, fontSize: Math.max(8, Math.round((textNode.fontSize() || 32) * scaleY)) });
    } else {
      onChange(id, {
        ...base,
        height: Math.max(16, Math.round(node.height() * scaleY)),
      });
    }
    node.scaleX(1);
    node.scaleY(1);
  }

  return (
    <div
      className="absolute inset-0"
      style={{ visibility: visible ? "visible" : "hidden", pointerEvents: interactive ? "auto" : "none" }}
      aria-hidden={!visible}
    >
      <Stage
        width={displayWidth || STAGE_WIDTH}
        height={height || STAGE_HEIGHT}
        scaleX={scale}
        scaleY={scale}
        ref={(node) => onRegister(view, node)}
        onMouseDown={(event) => {
          if (event.target === event.target.getStage()) onSelect(null);
        }}
        onTouchStart={(event) => {
          if (event.target === event.target.getStage()) onSelect(null);
        }}
      >
        <Layer ref={layerRef}>
          {layers.map((layer) => (
            <LayerNode
              key={layer.id}
              layer={layer}
              interactive={interactive}
              selected={interactive && selectedId === layer.id}
              onSelect={() => interactive && onSelect(layer.id)}
              onDragEnd={(node) => handleDragEnd(layer.id, node)}
              onTransformEnd={(node, type) => handleTransformEnd(layer.id, node, type)}
            />
          ))}
          {interactive && (
            <Transformer
              ref={trRef}
              rotateEnabled
              keepRatio={false}
              anchorSize={13}
              anchorCornerRadius={3}
              anchorStroke="#C8FF3D"
              anchorFill="#0B0F14"
              borderStroke="#C8FF3D"
              borderDash={[4, 4]}
              borderStrokeWidth={1}
              rotateAnchorOffset={22}
              boundBoxFunc={(oldBox, newBox) => (newBox.width < 18 || newBox.height < 18 ? oldBox : newBox)}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}

function LayerNode({
  layer,
  interactive,
  selected,
  onSelect,
  onDragEnd,
  onTransformEnd,
}: {
  layer: DesignLayer;
  interactive: boolean;
  selected: boolean;
  onSelect: () => void;
  onDragEnd: (node: Konva.Node) => void;
  onTransformEnd: (node: Konva.Node, type: DesignLayer["type"]) => void;
}) {
  const [image] = useImage(layer.src ?? "", "anonymous");

  if (layer.type === "image") {
    return (
      <KonvaImage
        id={layer.id}
        image={image}
        x={layer.x}
        y={layer.y}
        width={layer.width}
        height={layer.height}
        rotation={layer.rotation}
        opacity={layer.opacity}
        draggable={interactive}
        listening={interactive}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(event) => onDragEnd(event.target)}
        onTransformEnd={(event) => onTransformEnd(event.target, "image")}
        shadowColor={selected ? "#C8FF3D" : undefined}
        shadowBlur={selected ? 6 : 0}
      />
    );
  }

  return (
    <Text
      id={layer.id}
      text={layer.text ?? ""}
      x={layer.x}
      y={layer.y}
      width={layer.width}
      rotation={layer.rotation}
      opacity={layer.opacity}
      fontSize={layer.fontSize ?? 36}
      fontFamily={layer.fontFamily ?? "Space Grotesk Variable"}
      fontStyle={layer.fontStyle ?? "bold"}
      fill={layer.fill ?? "#ffffff"}
      letterSpacing={layer.letterSpacing ?? 0}
      align={layer.align ?? "center"}
      lineHeight={1.05}
      padding={2}
      draggable={interactive}
      listening={interactive}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(event) => onDragEnd(event.target)}
      onTransformEnd={(event) => onTransformEnd(event.target, "text")}
    />
  );
}
