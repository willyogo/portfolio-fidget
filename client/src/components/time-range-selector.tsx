import { Button } from "@/components/ui/button";
import { TIME_RANGES } from "@/lib/constants";

interface TimeRangeSelectorProps {
  selectedRange: string;
  onSelectRange: (range: string) => void;
}

export default function TimeRangeSelector({
  selectedRange,
  onSelectRange,
}: TimeRangeSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {TIME_RANGES.map((range) => (
        <Button
          key={range.value}
          variant={selectedRange === range.value ? "default" : "outline"}
          size="sm"
          onClick={() => onSelectRange(range.value)}
          className={`text-xs font-medium ${
            selectedRange === range.value
              ? ""
              : "bg-muted/30 hover:bg-muted"
          }`}
        >
          {range.label}
        </Button>
      ))}
    </div>
  );
}
