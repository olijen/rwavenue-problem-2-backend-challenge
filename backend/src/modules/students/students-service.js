const { ApiError, sendAccountVerificationEmail } = require("../../utils");
const {
    findAllStudents,
    findStudentById,
    findStudentDetail,
    findStudentToSetStatus,
    addOrUpdateStudent,
    deleteStudentById
} = require("./students-repository");

const STUDENT_NOT_FOUND = "Student not found";

const pick = (payload, keys) => {
    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(payload, key) && payload[key] !== undefined) {
            return payload[key];
        }
    }

    return undefined;
};

const emptyToNull = (value) => value === "" ? null : value;

const cleanUndefined = (payload) => Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined)
);

const normalizeStudentPayload = (payload) => cleanUndefined({
    userId: emptyToNull(pick(payload, ["userId", "id"])),
    name: emptyToNull(pick(payload, ["name"])),
    gender: emptyToNull(pick(payload, ["gender"])),
    dob: emptyToNull(pick(payload, ["dob", "dateOfBirth", "date_of_birth"])),
    phone: emptyToNull(pick(payload, ["phone"])),
    email: emptyToNull(pick(payload, ["email"])),
    class: emptyToNull(pick(payload, ["class", "className", "class_name"])),
    section: emptyToNull(pick(payload, ["section", "sectionName", "section_name"])),
    roll: emptyToNull(pick(payload, ["roll"])),
    admissionDate: emptyToNull(pick(payload, ["admissionDate", "admission_dt", "admission_date"])),
    fatherName: emptyToNull(pick(payload, ["fatherName", "father_name"])),
    fatherPhone: emptyToNull(pick(payload, ["fatherPhone", "father_phone"])),
    motherName: emptyToNull(pick(payload, ["motherName", "mother_name"])),
    motherPhone: emptyToNull(pick(payload, ["motherPhone", "mother_phone"])),
    guardianName: emptyToNull(pick(payload, ["guardianName", "guardian_name"])),
    guardianPhone: emptyToNull(pick(payload, ["guardianPhone", "guardian_phone"])),
    relationOfGuardian: emptyToNull(pick(payload, ["relationOfGuardian", "relation_of_guardian"])),
    currentAddress: emptyToNull(pick(payload, ["currentAddress", "current_address"])),
    permanentAddress: emptyToNull(pick(payload, ["permanentAddress", "permanent_address"])),
    systemAccess: pick(payload, ["systemAccess", "system_access", "is_active"])
});

const validateStudentId = (id) => {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
        throw new ApiError(400, "Invalid student id");
    }

    return numericId;
};

const ensureCreatePayload = (payload) => {
    if (!payload.name || !payload.email) {
        throw new ApiError(400, "Student name and email are required");
    }
};

const checkStudentId = async (id) => {
    const studentId = validateStudentId(id);
    const isStudentFound = await findStudentById(studentId);
    if (!isStudentFound) {
        throw new ApiError(404, STUDENT_NOT_FOUND);
    }

    return studentId;
}

const getAllStudents = async (payload) => {
    const students = await findAllStudents(payload);
    if (students.length <= 0) {
        throw new ApiError(404, "Students not found");
    }

    return students;
}

const getStudentDetail = async (id) => {
    const studentId = await checkStudentId(id);

    const student = await findStudentDetail(studentId);
    if (!student) {
        throw new ApiError(404, STUDENT_NOT_FOUND);
    }

    return student;
}

const addNewStudent = async (payload) => {
    const ADD_STUDENT_AND_EMAIL_SEND_SUCCESS = "Student added and verification email sent successfully.";
    const ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL = "Student added, but failed to send verification email.";
    const normalizedPayload = normalizeStudentPayload(payload);
    ensureCreatePayload(normalizedPayload);

    const result = await addOrUpdateStudent(normalizedPayload);
    if (!result.status) {
        const statusCode = result.message === "Email already exists" ? 409 : 500;
        throw new ApiError(statusCode, result.message);
    }

    try {
        await sendAccountVerificationEmail({ userId: result.userId, userEmail: normalizedPayload.email });
        return { id: result.userId, message: ADD_STUDENT_AND_EMAIL_SEND_SUCCESS };
    } catch (error) {
        return { id: result.userId, message: ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL }
    }
}

const updateStudent = async (payload) => {
    const studentId = await checkStudentId(payload.userId);
    const currentStudent = await getStudentDetail(studentId);
    const normalizedPayload = normalizeStudentPayload({ ...payload, userId: studentId });
    const result = await addOrUpdateStudent({
        ...currentStudent,
        ...normalizedPayload,
        userId: studentId
    });

    if (!result.status) {
        throw new ApiError(500, result.message);
    }

    return { message: result.message };
}

const setStudentStatus = async ({ userId, reviewerId, status }) => {
    const studentId = await checkStudentId(userId);
    if (typeof status !== "boolean") {
        throw new ApiError(400, "Student status must be boolean");
    }

    const affectedRow = await findStudentToSetStatus({ userId: studentId, reviewerId, status });
    if (affectedRow <= 0) {
        throw new ApiError(500, "Unable to disable student");
    }

    return { message: "Student status changed successfully" };
}

const deleteStudent = async (id) => {
    const studentId = await checkStudentId(id);
    const affectedRow = await deleteStudentById(studentId);
    if (affectedRow <= 0) {
        throw new ApiError(500, "Unable to delete student");
    }

    return { message: "Student deleted successfully" };
}

module.exports = {
    getAllStudents,
    getStudentDetail,
    addNewStudent,
    setStudentStatus,
    updateStudent,
    deleteStudent,
};
