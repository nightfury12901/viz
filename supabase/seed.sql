-- Demo seed data for exploring the platform
-- Run AFTER schema.sql and AFTER signing up a user in Supabase Auth.
-- Replace '00000000-0000-0000-0000-000000000000' with your actual auth.users UUID.

insert into courses (id, user_id, title, description, status, total_lessons, completed_lessons)
values (
  '11111111-1111-4111-8111-111111111101',
  '00000000-0000-0000-0000-000000000000',
  'Computer Networks',
  'Complete course on computer networking fundamentals',
  'ready',
  5,
  3
) on conflict (id) do nothing;

-- Chapters
insert into chapters (id, course_id, title, description, position) values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Introduction to Networks', 'Fundamentals of computer networking', 0),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'Data Link Layer', 'Framing, error detection, and flow control', 1),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 'Network Layer', 'IP addressing and routing', 2)
on conflict (id) do nothing;

-- Lessons
insert into lessons (id, chapter_id, title, description, learning_objectives, generation_status, video_url, duration, position) values
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201', 'What is a Computer Network?', 'Introduction to networking concepts',
   '["Understand what a computer network is", "Identify types of networks", "Understand network components"]'::jsonb,
   'completed', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 180, 0),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222201', 'Network Topologies', 'Bus, ring, star, and mesh topologies',
   '["Identify different network topologies", "Compare advantages and disadvantages"]'::jsonb,
   'completed', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 240, 1),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222201', 'The OSI Model', 'Seven layers of the OSI reference model',
   '["Name the 7 OSI layers", "Describe the function of each layer"]'::jsonb,
   'completed', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 300, 2),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222202', 'Framing', 'How data is packaged into frames',
   '["Understand framing techniques", "Identify frame boundaries"]'::jsonb,
   'rendering', null, 0, 0),
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222202', 'Error Detection', 'Parity, checksums, and CRC',
   '["Understand error types", "Apply CRC calculation"]'::jsonb,
   'queued', null, 0, 1)
on conflict (id) do nothing;

-- Flashcards
insert into flashcards (id, lesson_id, front, back, card_type) values
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301', 'What is a computer network?', 'A collection of interconnected devices that can communicate and share resources', 'definition'),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333301', 'What is LAN?', 'Local Area Network - a network confined to a small geographic area like a building', 'definition'),
  ('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333301', 'What is WAN?', 'Wide Area Network - a network spanning large geographic areas, potentially worldwide', 'definition'),
  ('44444444-4444-4444-8444-444444444404', '33333333-3333-4333-8333-333333333303', 'Name the 7 layers of the OSI model', 'Physical, Data Link, Network, Transport, Session, Presentation, Application', 'fact'),
  ('44444444-4444-4444-8444-444444444405', '33333333-3333-4333-8333-333333333303', 'What does OSI stand for?', 'Open Systems Interconnection', 'definition'),
  ('44444444-4444-4444-8444-444444444406', '33333333-3333-4333-8333-333333333303', 'What layer does IP operate at?', 'Network Layer (Layer 3)', 'fact')
on conflict (id) do nothing;

-- Demo quiz
insert into quizzes (id, lesson_id, title, questions) values
  ('55555555-5555-4555-8555-555555555501', '33333333-3333-4333-8333-333333333303', 'OSI Model Quiz',
   '[
     {
       "id": "q1",
       "type": "multiple_choice",
       "question": "How many layers does the OSI model have?",
       "options": ["5", "6", "7", "8"],
       "correct": 2,
       "explanation": "The OSI model has 7 layers: Physical, Data Link, Network, Transport, Session, Presentation, and Application."
     },
     {
       "id": "q2",
       "type": "multiple_choice",
       "question": "Which layer is responsible for end-to-end communication?",
       "options": ["Network Layer", "Transport Layer", "Session Layer", "Application Layer"],
       "correct": 1,
       "explanation": "The Transport layer (Layer 4) provides end-to-end communication and reliability."
     },
     {
       "id": "q3",
       "type": "true_false",
       "question": "The Physical layer handles logical addressing.",
       "correct": false,
       "explanation": "The Physical layer handles physical transmission of raw bits. Logical addressing is done by the Network layer."
     }
   ]'::jsonb)
on conflict (id) do nothing;
