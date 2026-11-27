-- Seed con datos ficticios en español (idempotente mediante UUIDs deterministas)

-- ============================================================================
-- Empleados
-- ============================================================================

insert into public.empleados (id, nombre, apellido, email, puesto, area, fecha_ingreso, estado)
values
	('10000000-0000-4000-8000-000000000001', 'Lucía', 'Fernández', 'lucia.fernandez@ejemplo.com.ar', 'Desarrolladora Senior', 'Sistemas', '2022-03-15', 'activo'),
	('10000000-0000-4000-8000-000000000002', 'Martín', 'Gómez', 'martin.gomez@ejemplo.com.ar', 'Técnico de Campo', 'Operaciones', '2021-08-01', 'activo'),
	('10000000-0000-4000-8000-000000000003', 'Sofía', 'Rodríguez', 'sofia.rodriguez@ejemplo.com.ar', 'Analista Contable', 'Administración', '2023-01-10', 'activo'),
	('10000000-0000-4000-8000-000000000004', 'Diego', 'Pérez', 'diego.perez@ejemplo.com.ar', 'Supervisor de Mantenimiento', 'Mantenimiento', '2020-05-20', 'activo'),
	('10000000-0000-4000-8000-000000000005', 'Valentina', 'López', 'valentina.lopez@ejemplo.com.ar', 'Soporte Técnico', 'Sistemas', '2024-02-12', 'activo'),
	('10000000-0000-4000-8000-000000000006', 'Federico', 'Sánchez', 'federico.sanchez@ejemplo.com.ar', 'Operario Especializado', 'Operaciones', '2019-11-04', 'licencia'),
	('10000000-0000-4000-8000-000000000007', 'Camila', 'Romero', 'camila.romero@ejemplo.com.ar', 'Coordinadora Comercial', 'Comercial', '2022-09-19', 'activo'),
	('10000000-0000-4000-8000-000000000008', 'Nicolás', 'Torres', 'nicolas.torres@ejemplo.com.ar', 'Técnico Junior', 'Mantenimiento', '2021-04-05', 'inactivo')
on conflict (id) do nothing;

-- ============================================================================
-- Clientes
-- ============================================================================

insert into public.clientes (id, razon_social, cuit, contacto, email, telefono, direccion, estado)
values
	('20000000-0000-4000-8000-000000000001', 'Metalúrgica del Sur S.A.', '30-71234567-8', 'Carlos Méndez', 'contacto@metalurgicasur.com.ar', '+54 11 4521-8890', 'Av. Hipólito Yrigoyen 4520, Lanús, Buenos Aires', 'activo'),
	('20000000-0000-4000-8000-000000000002', 'Logística Pampeana S.R.L.', '30-70987654-3', 'Mariana Álvarez', 'malvarez@logisticapampeana.com.ar', '+54 11 4890-1122', 'Ruta 8 Km 38, Pilar, Buenos Aires', 'activo'),
	('20000000-0000-4000-8000-000000000003', 'Estudio Contable Benítez y Asoc.', '30-69456123-1', 'Roberto Benítez', 'rbenitez@estudiobenitez.com.ar', '+54 11 4322-7741', 'Av. Corrientes 1250 Piso 6, CABA', 'activo'),
	('20000000-0000-4000-8000-000000000004', 'Agroservicios del Litoral S.A.', '30-71555999-4', 'Julieta Castro', 'jcastro@agrolitoral.com.ar', '+54 341 445-3300', 'Bv. Oroño 890, Rosario, Santa Fe', 'activo'),
	('20000000-0000-4000-8000-000000000005', 'Constructora Andina S.R.L.', '30-68321789-6', 'Hernán Quiroga', 'hquiroga@constructoraandina.com.ar', '+54 261 429-6600', 'Av. San Martín 1420, Mendoza', 'inactivo'),
	('20000000-0000-4000-8000-000000000006', 'Distribuidora Norteña S.A.', '30-71888222-9', 'Laura Villalba', 'lvillalba@distnortena.com.ar', '+54 351 471-9050', 'Av. Colón 3100, Córdoba', 'activo')
on conflict (id) do nothing;

-- ============================================================================
-- Herramientas
-- ============================================================================

insert into public.herramientas (id, nombre, codigo_serie, categoria, estado)
values
	('30000000-0000-4000-8000-000000000001', 'Notebook Lenovo ThinkPad T14', 'NB-2024-001', 'Informática', 'asignada'),
	('30000000-0000-4000-8000-000000000002', 'Notebook Dell Latitude 5440', 'NB-2024-002', 'Informática', 'asignada'),
	('30000000-0000-4000-8000-000000000003', 'Monitor Dell 24" P2422H', 'MON-2023-014', 'Informática', 'disponible'),
	('30000000-0000-4000-8000-000000000004', 'Taladro Percutor Bosch GSB 18V', 'HER-2023-005', 'Eléctrica', 'asignada'),
	('30000000-0000-4000-8000-000000000005', 'Multímetro Digital Fluke 117', 'MED-2022-003', 'Medición', 'asignada'),
	('30000000-0000-4000-8000-000000000006', 'Pinza Amperométrica Fluke 323', 'MED-2022-008', 'Medición', 'disponible'),
	('30000000-0000-4000-8000-000000000007', 'Amoladora Angular Makita 4.5"', 'HER-2021-011', 'Eléctrica', 'mantenimiento'),
	('30000000-0000-4000-8000-000000000008', 'Escalera Dieléctrica 6 Peldaños', 'SEG-2023-002', 'Seguridad', 'disponible'),
	('30000000-0000-4000-8000-000000000009', 'Cámara Termográfica FLIR C5', 'MED-2024-001', 'Medición', 'disponible'),
	('30000000-0000-4000-8000-000000000010', 'Impresora de Etiquetas Brother PT-E550W', 'INF-2020-009', 'Informática', 'baja')
on conflict (id) do nothing;

-- ============================================================================
-- Asignaciones (activas + historial de devoluciones)
-- ============================================================================

insert into public.asignaciones (id, herramienta_id, empleado_id, fecha_entrega, fecha_devolucion, observaciones)
values
	-- Historial devuelto
	('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000005', '2024-03-01', '2025-01-15', 'Reasignada por recambio de equipo'),
	('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000006', '2024-06-10', '2025-08-20', 'Devuelta antes de inicio de licencia'),
	('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', '2025-02-05', '2025-05-12', 'Devuelta en perfecto estado'),
	-- Asignaciones activas (coinciden con herramientas en estado 'asignada')
	('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2025-01-20', null, 'Incluye cargador y funda'),
	('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', '2025-02-01', null, 'Equipo principal de soporte'),
	('40000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', '2025-09-01', null, 'Con maletín y dos baterías'),
	('40000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000004', '2025-04-14', null, 'Calibrado en marzo 2025')
on conflict (id) do nothing;
