-- Demo seed data for exploring the platform without real API keys
-- Run AFTER schema.sql

-- Note: Replace 'your-user-id-here' with an actual auth user UUID after signup

-- Demo course: Computer Networks
insert into courses (id, user_id, title, description, status, total_lessons, completed_lessons)
values (
  'demo-course-1',
  'your-user-id-here',
  'Computer Networks',
  'Complete course on computer networking fundamentals',
  'ready',
  12,
  5
) on conflict do nothing;

-- Chapters
insert into chapters (id, course_id, title, description, position) values
  ('demo-ch-1', 'demo-course-1', 'Introduction to Networks', 'Fundamentals of computer networking', 0),
  ('demo-ch-2', 'demo-course-1', 'Data Link Layer', 'Framing, error detection, and flow control', 1),
  ('demo-ch-3', 'demo-course-1', 'Network Layer', 'IP addressing and routing', 2)
on conflict do nothing;

-- Lessons
insert into lessons (id, chapter_id, title, description, learning_objectives, generation_status, duration, position) values
  ('demo-l-1', 'demo-ch-1', 'What is a Computer Network?', 'Introduction to networking concepts',
   '["Understand what a computer network is", "Identify types of networks", "Understand network components"]',
   'completed', 180, 0),
  ('demo-l-2', 'demo-ch-1', 'Network Topologies', 'Bus, ring, star, and mesh topologies',
   '["Identify different network topologies", "Compare advantages and disadvantages"]',
   'completed', 240, 1),
  ('demo-l-3', 'demo-ch-1', 'The OSI Model', 'Seven layers of the OSI reference model',
   '["Name the 7 OSI layers", "Describe the function of each layer"]',
   'completed', 300, 2),
  ('demo-l-4', 'demo-ch-2', 'Framing', 'How data is packaged into frames',
   '["Understand framing techniques", "Identify frame boundaries"]',
   'rendering', 0, 0),
  ('demo-l-5', 'demo-ch-2', 'Error Detection', 'Parity, checksums, and CRC',
   '["Understand error types", "Apply CRC calculation"]',
   'queued', 0, 1)
on conflict do nothing;

-- Flashcards
insert into flashcards (lesson_id, front, back, card_type) values
  ('demo-l-1', 'What is a computer network?', 'A collection of interconnected devices that can communicate and share resources', 'definition'),
  ('demo-l-1', 'What is LAN?', 'Local Area Network - a network confined to a small geographic area like a building', 'definition'),
  ('demo-l-1', 'What is WAN?', 'Wide Area Network - a network spanning large geographic areas, potentially worldwide', 'definition'),
  ('demo-l-3', 'Name the 7 layers of the OSI model', 'Physical, Data Link, Network, Transport, Session, Presentation, Application', 'fact'),
  ('demo-l-3', 'What does OSI stand for?', 'Open Systems Interconnection', 'definition'),
  ('demo-l-3', 'What layer does IP operate at?', 'Network Layer (Layer 3)', 'fact')
on conflict do nothing;

-- Demo quiz
insert into quizzes (lesson_id, title, questions) values
  ('demo-l-3', 'OSI Model Quiz',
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
   ]')
on conflict do nothing;
