import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, type Relation } from 'typeorm';
import { ImportRowStatus } from './import-row-status.enum.js';
import { ImportRun } from './import-run.entity.js';

/**
 * Staging: cada fila del CSV tal como vino, sea válida o no (CSV-01). Así ningún registro se
 * pierde aunque no pase al catálogo.
 */
@Entity({ name: 'import_rows' })
@Unique('uq_import_rows_run_line', ['runId', 'lineNumber'])
@Check('ck_import_rows_line_number', 'line_number > 0')
export class ImportRow {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  @Column({ name: 'run_id', type: 'integer' })
  runId: number;

  @ManyToOne(() => ImportRun, (run) => run.rows, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'run_id', foreignKeyConstraintName: 'fk_import_rows_run' })
  run: Relation<ImportRun>;

  /** Número de línea en el archivo físico (la 1 es el encabezado). */
  @Column({ name: 'line_number', type: 'integer' })
  lineNumber: number;

  /** La línea original, sin normalizar. */
  @Column({ type: 'text' })
  raw: string;

  @Column({ type: 'enum', enum: ImportRowStatus, enumName: 'import_row_status' })
  status: ImportRowStatus;

  @Column({ type: 'jsonb', default: () => `'[]'::jsonb` })
  reasons: string[];

  @Column({ type: 'jsonb', default: () => `'[]'::jsonb` })
  warnings: string[];
}
