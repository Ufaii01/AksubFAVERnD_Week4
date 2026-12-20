import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import request from "supertest";
import EventRepository from "../src/repositories/eventRepository";
import AuthRepository from "../src/repositories/authRepository";
import { transporter } from "../src/config/mailer";
import { UPLOAD_DIR } from "../src/config/multer";
import app from "../src/index";

jest.mock("../src/repositories/eventRepository");
jest.mock("../src/repositories/authRepository");

const mockRepo = EventRepository as jest.Mocked<typeof EventRepository>;
const mockAuthRepo = AuthRepository as jest.Mocked<typeof AuthRepository>;

const SAMPLE = path.join(__dirname, "fixtures/sample.png");
const fields = {
    title: "Tech Conference 2099",
    description: "Annual tech conference with amazing speakers",
    location: "Jakarta",
    date: "2099-12-01",
    price: "100000",
    maxAttendees: "200",
    category: "conference",
};

let organizer: string;
let otherOrganizer: string;
let filesBefore: string[];

const uploads = () => fs.readdirSync(UPLOAD_DIR).sort();

beforeAll(() => {
    process.env.JWT_SECRET = "test-secret";
    organizer = `Bearer ${jwt.sign({ id: 2, role: "organizer" }, "test-secret")}`;
    otherOrganizer = `Bearer ${jwt.sign({ id: 3, role: "organizer" }, "test-secret")}`;
});

beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    filesBefore = uploads();
});

afterEach(() => {
    uploads().filter((f) => !filesBefore.includes(f)).forEach((f) => fs.unlinkSync(path.join(UPLOAD_DIR, f)));
});

describe("JWT middleware", () => {
    it.each([
        ["TOKEN_MISSING", () => ""],
        ["TOKEN_INVALID", () => "Bearer bukan.token.asli"],
        ["TOKEN_EXPIRED", () => `Bearer ${jwt.sign({ id: 1, role: "attendee" }, "test-secret", { expiresIn: -10 })}`],
    ])("membedakan error %s", async (detail, header) => {
        const response = await request(app).get("/api/events").set("Authorization", header());

        expect(response.status).toBe(401);
        expect(response.body.detail).toBe(detail);
    });
});

describe("Upload gambar", () => {
    const upload = (method: "post" | "put", url: string, token: string) => {
        const req = request(app)[method](url).set("Authorization", token);
        Object.entries(fields).forEach(([key, value]) => req.field(key, value));
        return req;
    };

    it("menyimpan file, path, owner, dan tipe data yang benar", async () => {
        mockRepo.create.mockImplementation(async (data: any) => ({ id: 1, ...data }));

        const response = await upload("post", "/api/events", organizer).attach("image", SAMPLE);

        expect(response.status).toBe(201);
        expect(mockRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            organizerId: 2,
            price: 100000,
            maxAttendees: 200,
            date: new Date("2099-12-01"),
            image: expect.stringMatching(/^uploads\/.+\.png$/),
        }));
        expect(uploads().length).toBe(filesBefore.length + 1);
    });

    it("menghapus file baru jika database gagal", async () => {
        mockRepo.create.mockRejectedValue(new Error("db down"));

        const response = await upload("post", "/api/events", organizer).attach("image", SAMPLE);

        expect(response.status).toBe(500);
        expect(uploads()).toEqual(filesBefore);
    });

    it("menghapus file baru jika validasi gagal", async () => {
        const response = await request(app).post("/api/events").set("Authorization", organizer)
            .field("title", "x").attach("image", SAMPLE);

        expect(response.status).toBe(400);
        expect(uploads()).toEqual(filesBefore);
    });

    it("menghapus file lama setelah gambar diganti", async () => {
        const oldFile = path.join(UPLOAD_DIR, "old-test-image.png");
        fs.copyFileSync(SAMPLE, oldFile);
        mockRepo.findById.mockResolvedValue({ id: 1, organizerId: 2, image: "uploads/old-test-image.png" } as any);
        mockRepo.update.mockResolvedValue({ id: 1 } as any);

        const response = await upload("put", "/api/events/1", organizer).attach("image", SAMPLE);

        expect(response.status).toBe(200);
        expect(fs.existsSync(oldFile)).toBe(false);
    });

    it("mempertahankan file lama jika update database gagal", async () => {
        const oldFile = path.join(UPLOAD_DIR, "old-test-image.png");
        fs.copyFileSync(SAMPLE, oldFile);
        mockRepo.findById.mockResolvedValue({ id: 1, organizerId: 2, image: "uploads/old-test-image.png" } as any);
        mockRepo.update.mockRejectedValue(new Error("db down"));

        const response = await upload("put", "/api/events/1", organizer).attach("image", SAMPLE);

        expect(response.status).toBe(500);
        expect(uploads()).toEqual([...filesBefore, "old-test-image.png"].sort());
    });

    it("menolak selain pemilik tanpa menyimpan file", async () => {
        mockRepo.findById.mockResolvedValue({ id: 1, organizerId: 2 } as any);

        const response = await upload("put", "/api/events/1", otherOrganizer)
            .set("Connection", "keep-alive").attach("image", SAMPLE);

        expect(response.status).toBe(403);
        expect(uploads()).toEqual(filesBefore);
    });

    it("menolak file yang bukan gambar", async () => {
        const response = await upload("post", "/api/events", organizer)
            .attach("image", path.join(__dirname, "fixtures/not-image.txt"));

        expect(response.status).toBe(400);
        expect(uploads()).toEqual(filesBefore);
    });

    it("menolak gambar di atas 2 MB", async () => {
        const response = await upload("post", "/api/events", organizer)
            .attach("image", Buffer.alloc(2 * 1024 * 1024 + 1), { filename: "big.png", contentType: "image/png" });

        expect(response.status).toBe(413);
        expect(uploads()).toEqual(filesBefore);
    });
});

describe("PUT /api/events/:id/image", () => {
    it("mengganti gambar dan menghapus file lama", async () => {
        const oldFile = path.join(UPLOAD_DIR, "old-test-image.png");
        fs.copyFileSync(SAMPLE, oldFile);
        mockRepo.findById.mockResolvedValue({ id: 1, organizerId: 2, image: "uploads/old-test-image.png" } as any);
        mockRepo.update.mockResolvedValue({ id: 1 } as any);

        const response = await request(app).put("/api/events/1/image").set("Authorization", organizer).attach("image", SAMPLE);

        expect(response.status).toBe(200);
        expect(mockRepo.update).toHaveBeenCalledWith(1, { image: expect.stringMatching(/^uploads\/.+\.png$/) });
        expect(fs.existsSync(oldFile)).toBe(false);
    });

    it("menghapus file baru jika database gagal", async () => {
        mockRepo.findById.mockResolvedValue({ id: 1, organizerId: 2 } as any);
        mockRepo.update.mockRejectedValue(new Error("db down"));

        const response = await request(app).put("/api/events/1/image").set("Authorization", organizer).attach("image", SAMPLE);

        expect(response.status).toBe(500);
        expect(uploads()).toEqual(filesBefore);
    });

    it("mengembalikan 400 jika tidak ada file", async () => {
        mockRepo.findById.mockResolvedValue({ id: 1, organizerId: 2 } as any);

        const response = await request(app).put("/api/events/1/image").set("Authorization", organizer);

        expect(response.status).toBe(400);
        expect(mockRepo.update).not.toHaveBeenCalled();
    });
});

describe("POST /api/admin/emails", () => {
    const body = { to: "john@example.com", subject: "Info", message: "Halo John" };
    const send = (role: string, data: object) => request(app).post("/api/admin/emails")
        .set("Authorization", `Bearer ${jwt.sign({ id: 4, role }, "test-secret")}`).send(data);

    it("mengirim email jika admin", async () => {
        const sendMail = (jest.spyOn(transporter, "sendMail") as jest.SpyInstance).mockResolvedValue({});

        const response = await send("admin", body);

        expect(response.status).toBe(200);
        expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: body.to, subject: body.subject, text: body.message }));
    });

    it("menolak selain admin dan data tidak valid tanpa mengirim email", async () => {
        const sendMail = (jest.spyOn(transporter, "sendMail") as jest.SpyInstance).mockResolvedValue({});

        expect((await send("organizer", body)).status).toBe(403);
        expect((await send("admin", { ...body, to: "bukan-email" })).status).toBe(400);
        expect(sendMail).not.toHaveBeenCalled();
    });

    it("mengembalikan 502 jika server email gagal", async () => {
        (jest.spyOn(transporter, "sendMail") as jest.SpyInstance).mockRejectedValue(new Error("SMTP down"));

        expect((await send("admin", body)).status).toBe(502);
    });
});

describe("Auth", () => {
    it("registrasi tetap berhasil walau email gagal terkirim", async () => {
        const sendMail = (jest.spyOn(transporter, "sendMail") as jest.SpyInstance).mockRejectedValue(new Error("SMTP down"));
        mockAuthRepo.findByEmail.mockResolvedValue(null);
        mockAuthRepo.register.mockResolvedValue({ id: 1, name: "John Doe", email: "john@example.com", role: "attendee" });

        const response = await request(app).post("/api/auth/register")
            .send({ name: "John Doe", email: "john@example.com", password: "Password1" });

        expect(response.status).toBe(201);
        expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: "john@example.com" }));
    });

    it("login tanpa password mengembalikan 400", async () => {
        const response = await request(app).post("/api/auth/login").send({ email: "john@example.com" });

        expect(response.status).toBe(400);
    });

    it("login gagal ke-6 dalam semenit mengembalikan 429", async () => {
        mockAuthRepo.findByEmail.mockResolvedValue(null);
        let status = 0;
        for (let i = 0; i < 6; i++) {
            const response = await request(app).post("/api/auth/login").send({ email: "a@b.com", password: "x" });
            status = response.status;
        }

        expect(status).toBe(429);
    });
});
