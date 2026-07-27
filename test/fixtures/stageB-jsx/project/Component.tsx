export function Component({ active, extra }: { active: boolean; extra: string }) {
  return (
    <div>
      <button className="btn">Click</button>
      <span className={`widget ${extra}`}>Widget</span>
      <span className={active ? "card" : "other"}>Toggle</span>
    </div>
  );
}
