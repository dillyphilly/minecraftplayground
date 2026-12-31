interface ViewSwitchProps<T extends string> {
  views: readonly { id: T; name: string }[];
  current: T;
  onChange: (view: T) => void;
}

export function ViewSwitch<T extends string>({ views, current, onChange }: ViewSwitchProps<T>) {
  return (
    <div className="view-switch" role="group" aria-label="View">
      {views.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={id === current} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}
