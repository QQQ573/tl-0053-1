import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Application,
  Container,
  Graphics,
  Text,
  TextStyle,
  Rectangle,
  FederatedPointerEvent,
} from 'pixi.js';
import { useGameStore } from '@/store/useGameStore';
import {
  BRANDS,
  SHIFTS,
  BRAND_COLORS,
  SHIFT_LABELS,
  slotKeyToString,
  getAllSlotKeys,
  type SlotKey,
  type SlotStatus,
} from '@/game/types';

const CELL_WIDTH = 160;
const CELL_HEIGHT = 130;
const CELL_GAP = 16;
const BOARD_PADDING = 24;
const CORNER_RADIUS = 12;

const STATUS_COLORS: Record<SlotStatus, { border: string; glow: string }> = {
  normal: { border: '#10B981', glow: 'rgba(16, 185, 129, 0.4)' },
  warn: { border: '#F59E0B', glow: 'rgba(245, 158, 11, 0.5)' },
  short: { border: '#EF4444', glow: 'rgba(239, 68, 68, 0.5)' },
  spoiled: { border: '#EF4444', glow: 'rgba(239, 68, 68, 0.6)' },
};

interface SlotCellData {
  slotKey: SlotKey;
  container: Container;
  bg: Graphics;
  border: Graphics;
  glow: Graphics;
  brandLogo: Container;
  shiftText: Text;
  demandText: Text;
  boxesText: Text;
  workersText: Text;
  progressBar: Graphics;
  progressFill: Graphics;
  isSelected: boolean;
}

export default function BoardStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const cellsRef = useRef<Map<string, SlotCellData>>(new Map());
  const boardContainerRef = useRef<Container | null>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 500 });

  const state = useGameStore((s) => s.state);
  const selectSlot = useGameStore((s) => s.selectSlot);
  const allocateBox = useGameStore((s) => s.allocateBox);
  const deallocateBox = useGameStore((s) => s.deallocateBox);
  const allocateWorker = useGameStore((s) => s.allocateWorker);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateSize = () => {
      if (!containerRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      setDimensions({ width: clientWidth, height: clientHeight });
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (!containerRef.current || appRef.current) return;

    const app = new Application();
    app.init({
      width: dimensions.width,
      height: dimensions.height,
      backgroundAlpha: 0,
      resolution: window.devicePixelRatio || 2,
      autoDensity: true,
    }).then(() => {
      if (!containerRef.current) return;
      containerRef.current.appendChild(app.canvas);
      appRef.current = app;

      const boardContainer = new Container();
      app.stage.addChild(boardContainer);
      boardContainerRef.current = boardContainer;

      createBoardCells(boardContainer);
      updateBoardPosition();
    });

    return () => {
      app.destroy(true, { children: true, texture: true });
      appRef.current = null;
      cellsRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!appRef.current) return;
    appRef.current.renderer.resize(dimensions.width, dimensions.height);
    updateBoardPosition();
  }, [dimensions]);

  const updateBoardPosition = useCallback(() => {
    if (!boardContainerRef.current || !appRef.current) return;

    const totalWidth = 3 * CELL_WIDTH + 2 * CELL_GAP;
    const totalHeight = 3 * CELL_HEIGHT + 2 * CELL_GAP;

    boardContainerRef.current.x = (appRef.current.screen.width - totalWidth) / 2;
    boardContainerRef.current.y = (appRef.current.screen.height - totalHeight) / 2;
  }, []);

  const createBoardCells = (parent: Container) => {
    const slots = getAllSlotKeys();

    slots.forEach((slotKey, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);

      const cell = createSlotCell(slotKey);
      cell.container.x = col * (CELL_WIDTH + CELL_GAP);
      cell.container.y = row * (CELL_HEIGHT + CELL_GAP);

      parent.addChild(cell.container);
      cellsRef.current.set(slotKeyToString(slotKey), cell);
    });
  };

  const createSlotCell = (slotKey: SlotKey): SlotCellData => {
    const container = new Container();
    container.eventMode = 'static';
    container.cursor = 'pointer';
    container.hitArea = new Rectangle(0, 0, CELL_WIDTH, CELL_HEIGHT);

    const bg = new Graphics();
    bg.roundRect(0, 0, CELL_WIDTH, CELL_HEIGHT, CORNER_RADIUS);
    bg.fill({ color: 0x111c2e, alpha: 0.8 });
    container.addChild(bg);

    const glow = new Graphics();
    glow.roundRect(-3, -3, CELL_WIDTH + 6, CELL_HEIGHT + 6, CORNER_RADIUS + 3);
    glow.fill({ color: 0x3b82f6, alpha: 0 });
    glow.visible = false;
    container.addChild(glow);

    const border = new Graphics();
    border.roundRect(0, 0, CELL_WIDTH, CELL_HEIGHT, CORNER_RADIUS);
    border.stroke({ color: 0x10b981, width: 2 });
    container.addChild(border);

    const brandLogo = createBrandLogo(slotKey.brand);
    brandLogo.x = 16;
    brandLogo.y = 16;
    container.addChild(brandLogo);

    const shiftStyle = new TextStyle({
      fontFamily: 'system-ui, sans-serif',
      fontSize: 14,
      fontWeight: '500',
      fill: 0x94a3b8,
    });
    const shiftText = new Text({
      text: SHIFT_LABELS[slotKey.shift],
      style: shiftStyle,
    });
    shiftText.x = CELL_WIDTH - 16 - shiftText.width;
    shiftText.y = 18;
    container.addChild(shiftText);

    const demandLabelStyle = new TextStyle({
      fontFamily: 'system-ui, sans-serif',
      fontSize: 11,
      fill: 0x64748b,
    });
    const demandLabel = new Text({ text: '需求', style: demandLabelStyle });
    demandLabel.x = 16;
    demandLabel.y = 56;
    container.addChild(demandLabel);

    const demandStyle = new TextStyle({
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 20,
      fontWeight: '700',
      fill: 0xe2e8f0,
    });
    const demandText = new Text({ text: '0', style: demandStyle });
    demandText.x = 16;
    demandText.y = 72;
    container.addChild(demandText);

    const boxesLabelStyle = new TextStyle({
      fontFamily: 'system-ui, sans-serif',
      fontSize: 11,
      fill: 0x64748b,
    });
    const boxesLabel = new Text({ text: '已分配', style: boxesLabelStyle });
    boxesLabel.x = 80;
    boxesLabel.y = 56;
    container.addChild(boxesLabel);

    const boxesStyle = new TextStyle({
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 20,
      fontWeight: '700',
      fill: 0x60a5fa,
    });
    const boxesText = new Text({ text: '0', style: boxesStyle });
    boxesText.x = 80;
    boxesText.y = 72;
    container.addChild(boxesText);

    const progressBar = new Graphics();
    progressBar.roundRect(16, 100, CELL_WIDTH - 32, 8, 4);
    progressBar.fill({ color: 0x1e293b, alpha: 0.8 });
    container.addChild(progressBar);

    const progressFill = new Graphics();
    progressFill.roundRect(16, 100, 0, 8, 4);
    progressFill.fill({ color: 0x6366f1, alpha: 0.9 });
    container.addChild(progressFill);

    const workersStyle = new TextStyle({
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 12,
      fill: 0xfbbf24,
    });
    const workersText = new Text({ text: '👷 0', style: workersStyle });
    workersText.x = CELL_WIDTH - 16 - workersText.width;
    workersText.y = 100;
    container.addChild(workersText);

    container.on('pointerdown', (e: FederatedPointerEvent) => {
      e.stopPropagation();
      handleCellClick(slotKey, e);
    });

    return {
      slotKey,
      container,
      bg,
      border,
      glow,
      brandLogo,
      shiftText,
      demandText,
      boxesText,
      workersText,
      progressBar,
      progressFill,
      isSelected: false,
    };
  };

  const createBrandLogo = (brand: keyof typeof BRAND_COLORS): Container => {
    const container = new Container();
    const colors = BRAND_COLORS[brand];

    const bg = new Graphics();
    bg.circle(14, 14, 14);
    bg.fill(colors.primary);
    container.addChild(bg);

    const textStyle = new TextStyle({
      fontFamily: '"Space Grotesk", sans-serif',
      fontSize: 16,
      fontWeight: '900',
      fill: 0xffffff,
    });
    const text = new Text({
      text: colors.logo,
      style: textStyle,
    });
    text.anchor.set(0.5);
    text.x = 14;
    text.y = 15;
    container.addChild(text);

    return container;
  };

  const handleCellClick = (slotKey: SlotKey, e: FederatedPointerEvent) => {
    if (state.phase !== 'playing') return;

    const keyStr = slotKeyToString(slotKey);

    if (state.selectedSlot && slotKeyToString(state.selectedSlot) === keyStr) {
      if (e.button === 2 || e.shiftKey) {
        deallocateBox(slotKey);
      } else {
        allocateBox(slotKey);
      }
    } else {
      selectSlot(slotKey);
    }
  };

  useEffect(() => {
    if (!appRef.current) return;

    cellsRef.current.forEach((cell, key) => {
      const slot = state.slots[key];
      if (!slot) return;

      cell.demandText.text = String(slot.demand);
      cell.boxesText.text = String(slot.allocatedBoxes);
      cell.workersText.text = `👷 ${slot.allocatedWorkers}`;

      const progressRatio = slot.demand > 0
        ? Math.min(1, slot.allocatedBoxes / slot.demand)
        : 0;
      const progressWidth = (CELL_WIDTH - 32) * progressRatio;
      cell.progressFill.clear();
      cell.progressFill.roundRect(16, 100, progressWidth, 8, 4);

      const fillColor = slot.allocatedBoxes > slot.demand ? 0xef4444 : 0x6366f1;
      cell.progressFill.fill(fillColor);

      const statusColors = STATUS_COLORS[slot.status];
      cell.border.clear();
      cell.border.roundRect(0, 0, CELL_WIDTH, CELL_HEIGHT, CORNER_RADIUS);
      cell.border.stroke({ color: statusColors.border, width: 2, alpha: 1 });

      const isSelected = state.selectedSlot &&
        slotKeyToString(state.selectedSlot) === key;

      if (isSelected) {
        cell.glow.visible = true;
        cell.glow.alpha = 0.3 + Math.sin(Date.now() / 300) * 0.1;
      } else {
        cell.glow.visible = false;
      }
    });
  }, [state.slots, state.selectedSlot, state.phase]);

  useEffect(() => {
    if (!appRef.current) return;

    let animationId: number;
    const animate = () => {
      cellsRef.current.forEach((cell) => {
        const key = slotKeyToString(cell.slotKey);
        const isSelected = state.selectedSlot &&
          slotKeyToString(state.selectedSlot) === key;

        if (isSelected) {
          cell.glow.visible = true;
          cell.glow.alpha = 0.25 + Math.sin(Date.now() / 400) * 0.1;
        }
      });
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => cancelAnimationFrame(animationId);
  }, [state.selectedSlot]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative"
      onContextMenu={handleContextMenu}
    />
  );
}
