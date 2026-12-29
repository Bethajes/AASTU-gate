export default function PageHeader({ title, description, action = null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {description && <p className="text-slate-600 mt-0.5">{description}</p>}
      </div>
      {action}
    </div>
  )
}
