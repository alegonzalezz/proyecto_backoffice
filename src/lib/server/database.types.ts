export type EstadoEmpleado = 'activo' | 'inactivo' | 'licencia';
export type EstadoCliente = 'activo' | 'inactivo';
export type EstadoHerramienta = 'disponible' | 'asignada' | 'mantenimiento' | 'baja';
export type EstadoCita = 'pendiente' | 'finalizada' | 'suspendida';
export type EstadoProveedor = 'activo' | 'inactivo';

export type Empleado = {
	id: string;
	nombre: string;
	apellido: string;
	email: string;
	puesto: string;
	area: string;
	fecha_ingreso: string;
	salario: number;
	estado: EstadoEmpleado;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

export type Cliente = {
	id: string;
	razon_social: string;
	cuit: string;
	contacto: string;
	email: string;
	telefono: string | null;
	direccion: string | null;
	horas_semanales: number;
	estado: EstadoCliente;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

export type Herramienta = {
	id: string;
	nombre: string;
	codigo_serie: string;
	categoria: string;
	estado: EstadoHerramienta;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

export type Asignacion = {
	id: string;
	herramienta_id: string;
	empleado_id: string;
	fecha_entrega: string;
	fecha_devolucion: string | null;
	observaciones: string | null;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

export type AsignacionConRelaciones = Asignacion & {
	herramienta: Pick<Herramienta, 'id' | 'nombre' | 'codigo_serie' | 'categoria' | 'estado'> | null;
	empleado: Pick<Empleado, 'id' | 'nombre' | 'apellido' | 'email' | 'puesto' | 'area'> | null;
};

export type Cita = {
	id: string;
	cliente_id: string;
	fecha: string;
	hora_inicio: string;
	hora_fin: string;
	estado: EstadoCita;
	comentario_estado: string | null;
	observaciones: string | null;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

export type CitaEmpleado = {
	cita_id: string;
	empleado_id: string;
	created_at: string;
};

export type CitaConRelaciones = Cita & {
	cliente: Pick<
		Cliente,
		'id' | 'razon_social' | 'cuit' | 'direccion' | 'contacto' | 'telefono'
	> | null;
	empleados: Array<Pick<Empleado, 'id' | 'nombre' | 'apellido' | 'puesto' | 'area' | 'estado'>>;
};

export type Proveedor = {
	id: string;
	razon_social: string;
	cuit: string | null;
	rubro: string;
	que_vende: string;
	zona: string;
	direccion: string | null;
	horario_atencion: string | null;
	contacto: string | null;
	telefono: string | null;
	email: string | null;
	cbu_cvu: string | null;
	alias_pago: string | null;
	envio_en_el_dia: boolean;
	retiro_en_local: boolean;
	condicion_pago: string | null;
	notas: string | null;
	estado: EstadoProveedor;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

export type PaginatedResult<T> = {
	items: T[];
	total: number;
	page: number;
	pageSize: number;
	totalPages: number;
};

export type Database = {
	public: {
		Tables: {
			empleados: {
				Row: Empleado;
				Insert: {
					id?: string;
					nombre: string;
					apellido: string;
					email: string;
					puesto: string;
					area: string;
					fecha_ingreso: string;
					salario?: number;
					estado?: EstadoEmpleado;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					id?: string;
					nombre?: string;
					apellido?: string;
					email?: string;
					puesto?: string;
					area?: string;
					fecha_ingreso?: string;
					salario?: number;
					estado?: EstadoEmpleado;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [];
			};
			clientes: {
				Row: Cliente;
				Insert: {
					id?: string;
					razon_social: string;
					cuit: string;
					contacto: string;
					email: string;
					telefono?: string | null;
					direccion?: string | null;
					horas_semanales?: number;
					estado?: EstadoCliente;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					id?: string;
					razon_social?: string;
					cuit?: string;
					contacto?: string;
					email?: string;
					telefono?: string | null;
					direccion?: string | null;
					horas_semanales?: number;
					estado?: EstadoCliente;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [];
			};
			herramientas: {
				Row: Herramienta;
				Insert: {
					id?: string;
					nombre: string;
					codigo_serie: string;
					categoria: string;
					estado?: EstadoHerramienta;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					id?: string;
					nombre?: string;
					codigo_serie?: string;
					categoria?: string;
					estado?: EstadoHerramienta;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [];
			};
			asignaciones: {
				Row: Asignacion;
				Insert: {
					id?: string;
					herramienta_id: string;
					empleado_id: string;
					fecha_entrega?: string;
					fecha_devolucion?: string | null;
					observaciones?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					id?: string;
					herramienta_id?: string;
					empleado_id?: string;
					fecha_entrega?: string;
					fecha_devolucion?: string | null;
					observaciones?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: 'asignaciones_herramienta_id_fkey';
						columns: ['herramienta_id'];
						isOneToOne: false;
						referencedRelation: 'herramientas';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'asignaciones_empleado_id_fkey';
						columns: ['empleado_id'];
						isOneToOne: false;
						referencedRelation: 'empleados';
						referencedColumns: ['id'];
					}
				];
			};
			citas: {
				Row: Cita;
				Insert: {
					id?: string;
					cliente_id: string;
					fecha: string;
					hora_inicio: string;
					hora_fin: string;
					estado?: EstadoCita;
					comentario_estado?: string | null;
					observaciones?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					id?: string;
					cliente_id?: string;
					fecha?: string;
					hora_inicio?: string;
					hora_fin?: string;
					estado?: EstadoCita;
					comentario_estado?: string | null;
					observaciones?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: 'citas_cliente_id_fkey';
						columns: ['cliente_id'];
						isOneToOne: false;
						referencedRelation: 'clientes';
						referencedColumns: ['id'];
					}
				];
			};
			citas_empleados: {
				Row: CitaEmpleado;
				Insert: {
					cita_id: string;
					empleado_id: string;
					created_at?: string;
				};
				Update: {
					cita_id?: string;
					empleado_id?: string;
					created_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'citas_empleados_cita_id_fkey';
						columns: ['cita_id'];
						isOneToOne: false;
						referencedRelation: 'citas';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'citas_empleados_empleado_id_fkey';
						columns: ['empleado_id'];
						isOneToOne: false;
						referencedRelation: 'empleados';
						referencedColumns: ['id'];
					}
				];
			};
			proveedores: {
				Row: Proveedor;
				Insert: {
					id?: string;
					razon_social: string;
					cuit?: string | null;
					rubro: string;
					que_vende: string;
					zona: string;
					direccion?: string | null;
					horario_atencion?: string | null;
					contacto?: string | null;
					telefono?: string | null;
					email?: string | null;
					cbu_cvu?: string | null;
					alias_pago?: string | null;
					envio_en_el_dia?: boolean;
					retiro_en_local?: boolean;
					condicion_pago?: string | null;
					notas?: string | null;
					estado?: EstadoProveedor;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					id?: string;
					razon_social?: string;
					cuit?: string | null;
					rubro?: string;
					que_vende?: string;
					zona?: string;
					direccion?: string | null;
					horario_atencion?: string | null;
					contacto?: string | null;
					telefono?: string | null;
					email?: string | null;
					cbu_cvu?: string | null;
					alias_pago?: string | null;
					envio_en_el_dia?: boolean;
					retiro_en_local?: boolean;
					condicion_pago?: string | null;
					notas?: string | null;
					estado?: EstadoProveedor;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [];
			};
		};
		Views: Record<string, never>;
		Functions: Record<string, never>;
		Enums: {
			estado_empleado: EstadoEmpleado;
			estado_cliente: EstadoCliente;
			estado_herramienta: EstadoHerramienta;
			estado_cita: EstadoCita;
			estado_proveedor: EstadoProveedor;
		};
		CompositeTypes: Record<string, never>;
	};
};
