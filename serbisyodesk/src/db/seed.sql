-- ============================================================
--  SerbisyoDesk - sample data for demonstration
--  This file only runs when the database is empty.
-- ============================================================

INSERT INTO categories (id, name, slug, description) VALUES
  (1, 'Road and Drainage',   'road-drainage',      'Potholes, clogged canals, damaged sidewalks'),
  (2, 'Waste Collection',    'waste-collection',   'Uncollected garbage and illegal dumping'),
  (3, 'Street Lighting',     'street-lighting',    'Broken or missing street lights'),
  (4, 'Water Supply',        'water-supply',       'Interrupted or contaminated water service'),
  (5, 'Peace and Order',     'peace-order',        'Noise complaints, disputes, curfew issues'),
  (6, 'Health and Sanitation', 'health-sanitation', 'Dengue hotspots, stray animals, sanitary concerns');

INSERT INTO staff (id, full_name, role, is_active) VALUES
  (1, 'Rodolfo S. Ampo',    'Barangay Captain',     1),
  (2, 'Lorna P. Bautista',  'Barangay Secretary',   1),
  (3, 'Elmer T. Cabasa',    'Maintenance Crew Lead', 1),
  (4, 'Jocelyn M. Rivera',  'Barangay Health Worker', 1);

INSERT INTO requests
  (id, reference_no, category_id, assigned_staff_id, requester_name, contact_number,
   purok, description, priority, status, created_at, updated_at, resolved_at)
VALUES
  (1, 'SR-2026-0001', 3, NULL, 'Marilou D. Antalan', '09171234567', 'Purok 3',
   'The street light in front of the barangay hall has been out for a week. It is very dark at night and unsafe for students walking home.',
   'high', 'pending',
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 days'),
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 days'), NULL),

  (2, 'SR-2026-0002', 2, 3, 'Reynaldo C. Ocampo', '09182234567', 'Purok 5',
   'Garbage has not been collected for three days. The pile is already smelly and there are flies around it.',
   'normal', 'in_progress',
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 days'),
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), NULL),

  (3, 'SR-2026-0003', 1, 3, 'Teresita L. Mabini', '09193234567', 'Purok 1',
   'The canal beside the basketball court is clogged. Every time it rains hard the water reaches the houses.',
   'high', 'resolved',
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-12 days'),
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 days'),
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 days')),

  (4, 'SR-2026-0004', 4, NULL, 'Dennis A. Salazar', '09204234567', 'Purok 2',
   'We have had no water supply since Monday morning. The whole purok is affected and we are fetching water from the deep well.',
   'normal', 'pending',
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 day'),
   strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 day'), NULL);
