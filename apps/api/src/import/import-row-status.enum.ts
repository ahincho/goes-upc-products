/** Resultado de una fila del CSV en una ejecución de la carga (CU-01). */
export enum ImportRowStatus {
  /** Válida e insertada en el catálogo. */
  Loaded = 'loaded',
  /** Válida, pero su UPC ya estaba en el catálogo (carga repetida). */
  Skipped = 'skipped',
  /** Inválida: queda en cuarentena con sus motivos. */
  Rejected = 'rejected',
}
