import mongoose from 'mongoose';

const { Schema } = mongoose;

const paymentSchema = new Schema(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    userId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    date: {
      type: String,
      required: true,
    },
    time: {
      type: String,
      required: true,
    },
    items: {
      type: [String],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Payment amount must be greater than 0'],
    },
    method: {
      type: String,
      default: 'Online',
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true, collection: 'payments' }
);

// DB-level guard: never allow total payments to exceed the student's fixed totalFee
paymentSchema.pre('save', async function checkFeeLimit(next) {
  try {
    const StudentFee = mongoose.model('StudentFee');
    const feeDoc = await StudentFee.findOne({ student: this.student });
    if (!feeDoc) return next();

    const existing = await this.constructor.find(
      { student: this.student, _id: { $ne: this._id } },
      { amount: 1 }
    );
    const alreadyPaid = existing.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const pending = Math.max(Number(feeDoc.totalFee || 0) - alreadyPaid, 0);

    if (this.amount > pending) {
      return next(
        new Error(
          `Payment amount (₹${this.amount.toLocaleString(
            'en-IN'
          )}) exceeds pending fee (₹${pending.toLocaleString('en-IN')})`
        )
      );
    }
    return next();
  } catch (err) {
    return next(err);
  }
});

export default mongoose.model('Payment', paymentSchema);
