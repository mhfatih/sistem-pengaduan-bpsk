import React from "react";
import { Card, CardHeader, CardBody, cn } from "../../../ui";

const Panel = ({ icon, title, subtitle, action, className, bodyClassName, children, ...rest }) => (
  <Card className={cn("flex flex-col", className)} {...rest}>
    <CardHeader icon={icon} title={title} subtitle={subtitle} actions={action} />
    <CardBody className={cn("flex flex-1 flex-col", bodyClassName)}>{children}</CardBody>
  </Card>
);

export const EmptyState = ({ icon: Icon, text }) => (
  <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-subtle text-faint">
      <Icon size={20} strokeWidth={1.75} />
    </span>
    <p className="mt-3 text-sm text-muted">{text}</p>
  </div>
);

export default Panel;
