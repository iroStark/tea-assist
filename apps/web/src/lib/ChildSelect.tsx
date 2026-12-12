import { AsyncCombobox } from '../../../../packages/ui/src';
import { type Child, ageLabel } from '../../../../packages/contracts/src';
import { request } from './api';
import { useData } from '../app/providers';
export function ChildSelect({
  value,
  onChange,
  exportOnly = false,
}: {
  value: string;
  onChange: (value: string) => void;
  exportOnly?: boolean;
}) {
  const { data: selected } = useData<Child>(`/criancas/${value}`, !!value);
  return (
    <AsyncCombobox
      selectedOption={
        selected
          ? { value: selected.id, label: selected.nome, description: selected.codigo }
          : undefined
      }
      label="Criança"
      icon="child"
      value={value}
      onChange={onChange}
      required
      hint="Pesquise por nome ou código. Apenas aparecem crianças autorizadas."
      loadOptions={async (query, signal) => {
        const r = await request<{ data: Child[] }>('/criancas/pesquisa', {
          method: 'POST',
          body: { query, page: 1, pageSize: 50, exportOnly },
          signal,
        });
        return r.data.map((c) => ({
          value: c.id,
          label: c.nome,
          description: `${c.codigo} · ${ageLabel(c.idade_meses)}`,
        }));
      }}
    />
  );
}
