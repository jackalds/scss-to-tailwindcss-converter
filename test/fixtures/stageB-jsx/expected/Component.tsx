export function Component({ active, extra }: { active: boolean; extra: string }) {
  return (
    <div>
      <button className="text-red-500 p-2">Click</button>
      <span className={`widget ${extra}`}>Widget</span>
      <span className={active ? "card" : "other"}>Toggle</span>
    </div>
  );
}
