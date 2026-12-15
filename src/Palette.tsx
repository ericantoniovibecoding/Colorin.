import { useEffect, useState } from 'react';
import { codes, percentage, PAGE_SIZE, type Page, type Swatch } from './colors';
import type { ExportFormat } from './export';

type Actions = {
  favorites: number[];
  toggleFavorite: (key: number) => void;
  copy: (value: string) => void;
  copied: string;
};

export function Chip({ color }: { color: number }) {
  return (
    <span aria-hidden="true" className="chip checker">
      <span style={{ backgroundColor: codes(color).RGBA }} />
    </span>
  );
}

export function Favorite({ color, actions }: { color: number; actions: Actions }) {
  const saved = actions.favorites.includes(color);
  const hex = codes(color).HEX;
  return (
    <button
      type="button"
      className="link favorite-btn"
      aria-pressed={saved}
      aria-label={(saved ? 'Quitar favorito ' : 'Guardar favorito ') + hex}
      onClick={() => actions.toggleFavorite(color)}
    >
      {saved ? 'Quitar' : 'Guardar'}
    </button>
  );
}

function CopyHex({ hex, actions }: { hex: string; actions: Actions }) {
  return (
    <button type="button" className="link" aria-label={'Copiar HEX ' + hex} onClick={() => actions.copy(hex)}>
      {actions.copied === hex ? 'Copiado' : 'Copiar'}
    </button>
  );
}

export function Inspector({ color, total, actions }: { color: Swatch; total: number; actions: Actions }) {
  const values = codes(color.key);
  return (
    <section className="inspector" aria-label="Color seleccionado">
      <div className="selected-info">
        <Chip color={color.key} />
        <strong aria-live="polite">{values.HEX}</strong>
        <CopyHex hex={values.HEX} actions={actions} />
        <Favorite color={color.key} actions={actions} />
        {color.count !== undefined && total > 0 && (
          <small title={color.grouped ? 'Grupo de colores similares' : 'Píxeles de la imagen'}>
            {percentage(color.count, total)}
            {color.grouped ? ' del grupo' : ''}
          </small>
        )}
      </div>
      <details className="codes">
        <summary>Ver códigos de color</summary>
        {Object.entries(values).map(([label, value]) => (
          <div key={label} className="code-row">
            <b>{label}</b>
            <code>{value}</code>
            <button
              type="button"
              className="link"
              aria-label={'Copiar código ' + label + ' ' + value}
              onClick={() => actions.copy(value)}
            >
              {actions.copied === value ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        ))}
      </details>
    </section>
  );
}

type TableProps = {
  items: Swatch[];
  selected: Swatch | null;
  selectColor: (value: Swatch) => void;
  actions: Actions;
  total: number;
  percentages: boolean;
  caption: string;
};

export function ColorTable({ items, selected, selectColor, actions, total, percentages, caption }: TableProps) {
  return (
    <div className="table-box" role="region" aria-label={caption} tabIndex={0}>
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Color</th>
            <th scope="col">HEX</th>
            <th scope="col">RGB</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => {
            const { HEX, RGB } = codes(c.key);
            const ratio = percentage(c.count, total);
            return (
              <tr key={c.key} className={selected?.key === c.key ? 'is-selected' : undefined}>
                <td>
                  <button
                    type="button"
                    className="grid-color"
                    aria-pressed={selected?.key === c.key}
                    aria-label={'Seleccionar ' + HEX + (c.count !== undefined ? ' · ' + ratio : '')}
                    title={HEX + (c.count !== undefined ? ' · ' + ratio : '')}
                    onClick={() => selectColor(c)}
                  >
                    <Chip color={c.key} />
                  </button>
                </td>
                <td>
                  <code>{HEX}</code>
                  {percentages && c.count !== undefined && <small>{ratio}</small>}
                </td>
                <td>
                  <code>{RGB.slice(4, -1).replaceAll(' ', '')}</code>
                </td>
                <td>
                  <div className="row-actions">
                    <CopyHex hex={HEX} actions={actions} />
                    <Favorite color={c.key} actions={actions} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ExportLinks({
  onExport,
  disabled = false,
  label = 'Exportar',
}: {
  onExport: (format: ExportFormat) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="exports">
      <b>{label}</b>
      <span className="links">
        {(['PNG', 'JSON', 'CSS'] as const).map((format) => (
          <button type="button" className="link" disabled={disabled} key={format} onClick={() => onExport(format)}>
            {format}
          </button>
        ))}
      </span>
    </div>
  );
}

export function Pagination({ page, requestPage }: { page: Page; requestPage: (index: number) => void }) {
  const [value, setValue] = useState(String(page.index + 1));
  useEffect(() => setValue(String(page.index + 1)), [page.index]);
  const pages = Math.ceil(page.total / PAGE_SIZE);
  if (pages < 2) return null;
  return (
    <form
      className="pagination"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(value);
        if (Number.isInteger(n) && n >= 1 && n <= pages) requestPage(n - 1);
        else setValue(String(page.index + 1));
      }}
    >
      <button type="button" disabled={!page.index} onClick={() => requestPage(page.index - 1)}>
        Anterior
      </button>
      <label>
        <input
          type="number"
          aria-label="Número de página"
          min={1}
          max={pages}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />{' '}
        de {pages.toLocaleString('es-ES')}
      </label>
      <button type="button" disabled={page.index + 1 >= pages} onClick={() => requestPage(page.index + 1)}>
        Siguiente
      </button>
    </form>
  );
}
