import { Card } from "./Card";
import { Skeleton } from "./Skeleton";

export function ScreenSkeleton({ rows = 3 }: { rows?: number }) {
  const rowIds = Array.from({ length: rows }, (_, index) => index);
  return (
    <>
      <Card style={{ gap: 12 }}>
        <Skeleton width="50%" height={20} />
        <Skeleton width="85%" height={12} />
      </Card>
      <Card style={{ gap: 12 }}>
        <Skeleton width="40%" height={16} />
        {rowIds.map((index) => (
          <Skeleton key={index} width="100%" height={58} borderRadius={12} />
        ))}
      </Card>
    </>
  );
}
