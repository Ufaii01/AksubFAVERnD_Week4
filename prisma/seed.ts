import 'dotenv/config';
import bcrypt from 'bcrypt';
import { prisma } from '../src/prisma'

// Akun contoh, hanya untuk development.
const users = [
  { name: "Admin", email: "admin@evently.com", password: "Admin123", role: "admin" },
  { name: "Budi Organizer", email: "budi@evently.com", password: "Organizer123", role: "organizer" },
  { name: "Sari Organizer", email: "sari@evently.com", password: "Organizer123", role: "organizer" },
  { name: "Andi Attendee", email: "andi@evently.com", password: "Attendee123", role: "attendee" },
];

const events = [
  {
    organizer: "budi@evently.com",
    title: "Jakarta Tech Conference",
    description: "Konferensi teknologi tahunan dengan pembicara dari berbagai startup di Indonesia.",
    location: "Jakarta",
    daysFromNow: 30,
    price: 250000,
    maxAttendees: 500,
    category: "conference",
    isPublished: true,
  },
  {
    organizer: "budi@evently.com",
    title: "Workshop REST API dengan Express",
    description: "Belajar membuat REST API dari nol sampai autentikasi JWT dan upload gambar.",
    location: "Bandung",
    daysFromNow: 14,
    price: 100000,
    maxAttendees: 40,
    category: "workshop",
    isPublished: true,
  },
  {
    organizer: "budi@evently.com",
    title: "Seminar Karier di Dunia IT",
    description: "Sesi berbagi pengalaman tentang memulai karier sebagai software engineer.",
    location: "Online",
    daysFromNow: 45,
    price: 0,
    maxAttendees: 300,
    category: "seminar",
    isPublished: false,
  },
  {
    organizer: "sari@evently.com",
    title: "Konser Musik Akhir Pekan",
    description: "Konser musik outdoor bersama band indie lokal, lengkap dengan area kuliner.",
    location: "Yogyakarta",
    daysFromNow: 21,
    price: 150000,
    maxAttendees: 1000,
    category: "concert",
    isPublished: true,
  },
  {
    organizer: "sari@evently.com",
    title: "Charity Run 5K",
    description: "Lari santai 5 kilometer, seluruh hasil pendaftaran disumbangkan untuk pendidikan.",
    location: "Surabaya",
    daysFromNow: 60,
    price: 75000,
    maxAttendees: 800,
    category: "charity",
    isPublished: true,
  },
  {
    organizer: "sari@evently.com",
    title: "Festival Budaya Nusantara",
    description: "Pertunjukan tari, musik tradisional, dan pameran kerajinan dari berbagai daerah.",
    location: "Denpasar",
    daysFromNow: 90,
    price: 50000,
    maxAttendees: 600,
    category: "cultural",
    isPublished: false,
  },
];

const dateFromNow = (days: number) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

async function seedUsers() {
  for (const { password, ...user } of users) {
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.upsert({
      where: { email: user.email },
      create: { ...user, password: hashedPassword },
      update: {},
    });
  }

  console.log(`${users.length} users ready`);
}

async function seedEvents() {
  for (const { organizer, daysFromNow, ...event } of events) {
    const { id: organizerId } = await prisma.user.findUniqueOrThrow({ where: { email: organizer } });

    // title tidak unik di database, jadi dicek dulu supaya seed aman dijalankan berulang kali
    const existingEvent = await prisma.event.findFirst({ where: { title: event.title, organizerId } });
    if (existingEvent) continue;

    await prisma.event.create({
      data: { ...event, date: dateFromNow(daysFromNow), organizerId },
    });
  }

  console.log(`${events.length} events ready`);
}

async function main() {
  console.log('Starting seeding...');
  await seedUsers();
  await seedEvents();
  console.log('Seeding complete!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
