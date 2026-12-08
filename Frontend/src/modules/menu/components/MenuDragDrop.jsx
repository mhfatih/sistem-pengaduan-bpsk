import React, { useState } from "react";
import {
    GripVertical,
    Trash2,
    ChevronRight,
    ChevronDown,
    PlusCircle,
    Layers,
    FolderTree,
    AlertCircle
} from "lucide-react";
import { moduleLabel } from "../../../shared/utils/moduleLabel";
import { Card, CardHeader, CardBody, Badge, IconButton, cn } from "../../../ui";

const MenuDragDrop = ({
    modules,
    treeMenus,
    onAddModuleToMenu,
    onMoveMenuItem,
    onRemoveMenu,
    userPermissions = []
}) => {
    const [draggedItem, setDraggedItem] = useState(null);
    const [expandedParents, setExpandedParents] = useState({});

    // dropIndicator: { targetId: string/number, position: 'before' | 'after' | 'child' }
    const [dropIndicator, setDropIndicator] = useState(null);

    const canCreate = userPermissions.includes("menus.create");
    const canUpdate = userPermissions.includes("menus.update");
    const canDelete = userPermissions.includes("menus.delete");

    const toggleExpand = (id) => {
        setExpandedParents((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleDragStartModule = (e, module) => {
        const itemData = { type: "MODULE", data: module };
        setDraggedItem(itemData);
        e.dataTransfer.setData("text/plain", JSON.stringify(itemData));
        e.dataTransfer.effectAllowed = "copy";
    };

    const handleDragStartMenu = (e, menuItem) => {
        e.stopPropagation();
        const itemData = { type: "MENU", data: menuItem };
        setDraggedItem(itemData);
        e.dataTransfer.setData("text/plain", JSON.stringify(itemData));
        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragOverItem = (e, targetMenu) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = draggedItem?.type === "MODULE" ? "copy" : "move";

        const rect = e.currentTarget.getBoundingClientRect();
        const offsetY = e.clientY - rect.top;
        const height = rect.height;

        let position = "child";
        // 25% Teratas = Before (Pindah Sejajar di Atas)
        if (offsetY < height * 0.25) {
            position = "before";
        }
        // 25% Terbawah = After (Pindah Sejajar di Bawah)
        else if (offsetY > height * 0.75) {
            position = "after";
        }

        setDropIndicator({ targetId: targetMenu.id, position });
    };

    const handleDragLeaveItem = (e) => {
        e.preventDefault();
        setDropIndicator(null);
    };

    const handleDropOnItem = (e, targetMenu) => {
        e.preventDefault();
        e.stopPropagation();

        if (!draggedItem || !dropIndicator) return;

        const { position } = dropIndicator;

        if (draggedItem.type === "MODULE") {
            if (position === "child") {
                onAddModuleToMenu(draggedItem.data.id, targetMenu.id);
            } else {
                onAddModuleToMenu(draggedItem.data.id, targetMenu.parent_id || null, position, targetMenu.id);
            }
        } else if (draggedItem.type === "MENU") {
            // Mencegah menu di-drop ke dirinya sendiri
            if (draggedItem.data.id === targetMenu.id) {
                setDropIndicator(null);
                setDraggedItem(null);
                return;
            }

            if (position === "child") {
                onMoveMenuItem(draggedItem.data.id, targetMenu.id, "child", targetMenu.id);
            } else {
                onMoveMenuItem(draggedItem.data.id, targetMenu.parent_id || null, position, targetMenu.id);
            }
        }

        setDropIndicator(null);
        setDraggedItem(null);
    };

    const handleDropRoot = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!draggedItem) return;

        if (draggedItem.type === "MODULE") {
            onAddModuleToMenu(draggedItem.data.id, null);
        } else if (draggedItem.type === "MENU") {
            onMoveMenuItem(draggedItem.data.id, null);
        }

        setDropIndicator(null);
        setDraggedItem(null);
    };

    const renderMenuItem = (item, index, level = 0) => {
        const hasChildren = item.children && item.children.length > 0;
        const isExpanded = expandedParents[item.id] !== false;

        const isCurrentTarget = dropIndicator?.targetId === item.id;
        const isBefore = isCurrentTarget && dropIndicator?.position === "before";
        const isAfter = isCurrentTarget && dropIndicator?.position === "after";
        const isChildHover = isCurrentTarget && dropIndicator?.position === "child";

        return (
            <div key={item.id} className="relative my-1 space-y-1.5">
                {isBefore && <div className="my-0.5 h-1 rounded-full bg-accent transition-all" />}

                <div
                    draggable={canUpdate}
                    onDragStart={(e) => handleDragStartMenu(e, item)}
                    onDragOver={(e) => handleDragOverItem(e, item)}
                    onDragLeave={handleDragLeaveItem}
                    onDrop={(e) => handleDropOnItem(e, item)}
                    className={cn(
                        "group relative flex items-center justify-between rounded-control border bg-surface p-2.5 transition-all",
                        isChildHover ? "border-accent bg-accent-soft" : "border-line hover:border-line-strong",
                        level > 0 && "ml-6 border-l-4 border-l-accent/60"
                    )}
                >
                    <div className="flex min-w-0 items-center gap-2.5">
                        {canUpdate && (
                            <span className="cursor-grab text-faint hover:text-ink active:cursor-grabbing">
                                <GripVertical size={16} />
                            </span>
                        )}

                        {hasChildren ? (
                            <button type="button" onClick={() => toggleExpand(item.id)} className="rounded p-1 text-muted hover:bg-subtle">
                                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                        ) : (
                            <span className="w-6" />
                        )}

                        <span className="truncate text-sm font-medium text-ink">{item.module_name ? moduleLabel(item.module_name) : "Modul tanpa nama"}</span>
                        <Badge tone="accent">{level === 0 ? "Induk" : "Submenu"}</Badge>
                    </div>

                    {canDelete && <IconButton icon={Trash2} tone="danger" label="Keluarkan dari navigasi" size={15} onClick={() => onRemoveMenu(item.id)} />}
                </div>

                {/* Garis penanda drop di bawah */}
                {isAfter && <div className="my-0.5 h-1 rounded-full bg-accent transition-all" />}

                {hasChildren && isExpanded && (
                    <div className="ml-4 space-y-1.5 border-l-2 border-dashed border-line pl-2">
                        {item.children.map((child, idx) => renderMenuItem(child, idx, level + 1))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-4">
                <CardHeader icon={Layers} title="Modul tersedia" />
                <CardBody className="space-y-4">
                    <p className="text-xs leading-relaxed text-muted">
                        Arahkan kursor ke <strong className="text-ink">atas/bawah</strong> item untuk urutan sejajar. Lepas di <strong className="text-ink">tengah</strong> item untuk menjadikannya submenu.
                    </p>
                    <div className="max-h-[550px] space-y-2 overflow-y-auto pr-1">
                        {modules.map((mod) => (
                            <div
                                key={mod.id}
                                draggable={canCreate}
                                onDragStart={(e) => handleDragStartModule(e, mod)}
                                className="group flex cursor-grab items-center justify-between rounded-control border border-line bg-subtle/50 p-2.5 transition hover:border-line-strong hover:bg-subtle active:cursor-grabbing"
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <GripVertical size={16} className="shrink-0 text-faint group-hover:text-muted" />
                                    <span className="truncate text-sm font-medium text-ink">{moduleLabel(mod.name)}</span>
                                </div>
                                {canCreate && <IconButton icon={PlusCircle} tone="accent" label="Tambah ke root navigasi" size={16} onClick={() => onAddModuleToMenu(mod.id, null)} />}
                            </div>
                        ))}
                    </div>
                </CardBody>
            </Card>

            {/* Panel kanan: struktur navigasi */}
            <Card className="lg:col-span-8">
                <CardHeader icon={FolderTree} title="Struktur menu navigasi" />
                <CardBody>
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                        }}
                        onDrop={handleDropRoot}
                        className="min-h-[450px] space-y-2 rounded-card border-2 border-dashed border-line bg-subtle/30 p-4"
                    >
                        {treeMenus.length === 0 ? (
                            <div className="flex h-64 flex-col items-center justify-center space-y-2 text-center text-faint">
                                <AlertCircle size={34} strokeWidth={1.5} />
                                <p className="text-sm italic">Belum ada susunan menu. Tarik modul dari panel kiri ke sini.</p>
                            </div>
                        ) : (
                            treeMenus.map((menu, idx) => renderMenuItem(menu, idx, 0))
                        )}
                    </div>
                </CardBody>
            </Card>
        </div>
    );
};

export default MenuDragDrop;
