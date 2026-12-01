import { Column, Entity, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { ImportRow } from './import-row.entity.js';

/** Una ejecución de la carga inicial, con su resumen (HU-01 CA4). */
@Entity({ name: 'import_runs' })
export class ImportRun {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  @Column({ name: 'source_file', type: 'varchar', length: 255 })
  sourceFile: string;

  @Column({ name: 'started_at', type: 'timestamptz', default: () => 'now()' })
  startedAt: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  summary: Record<string, unknown> | null;

  @OneToMany(() => ImportRow, (row) => row.run)
  rows: Relation<ImportRow[]>;
}
