import React from "react";
import { Badge } from "../../ui";

// Lencana nama wilayah kerja (WKP), terutama buat Superadmin yang melihat semua wilayah
const WorkAreaBadge = ({ name }) => (name ? <Badge tone="accent">{name}</Badge> : null);

export default WorkAreaBadge;
