import React, { useEffect, useState } from 'react';
import { studentService } from './services/studentService.js';

const emptyForm = { rollNo: '', name: '', age: '', branch: '' };

function StudentForm({ onAdd, busy }) {
  const [form, setForm] = useState(emptyForm);
  async function submit(event) {
    event.preventDefault();
    const success = await onAdd({ ...form, age: Number(form.age) });
    if (success) setForm(emptyForm);
  }
  return (
    <form className="form" onSubmit={submit}>
      {[
        ['rollNo', 'Roll number', 'CSE301'],
        ['name', 'Student name', 'Aditi'],
        ['age', 'Age', '20'],
        ['branch', 'Branch', 'CSE']
      ].map(([key, label, placeholder]) => (
        <label key={key}>
          {label}
          <input required type={key === 'age' ? 'number' : 'text'} min={key === 'age' ? 1 : undefined}
            step={key === 'age' ? 1 : undefined} placeholder={placeholder} value={form[key]}
            onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
        </label>
      ))}
      <button disabled={busy} type="submit">{busy ? 'Please wait…' : 'Add student'}</button>
    </form>
  );
}

function StudentList({ students, onDelete, busy, loading }) {
  if (loading) return <p className="muted">Loading students…</p>;
  if (!students.length) return <p className="muted">No students yet. Add your first student above.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Roll number</th><th>Name</th><th>Age</th><th>Branch</th><th>Action</th></tr></thead>
        <tbody>{students.map((student) => (
          <tr key={student._id}>
            <td>{student.rollNo}</td><td>{student.name}</td><td>{student.age}</td><td>{student.branch}</td>
            <td><button className="delete" disabled={busy} onClick={() => onDelete(student._id)}>Delete</button></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    try { setStudents(await studentService.list()); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { refresh(); }, []);

  async function add(student) {
    setBusy(true); setError(''); setMessage('');
    try {
      await studentService.add(student);
      setMessage('Student added');
      await refresh();
      return true;
    } catch (err) { setError(err.message); return false; }
    finally { setBusy(false); }
  }

  async function remove(id) {
    setBusy(true); setError(''); setMessage('');
    try {
      await studentService.remove(id);
      setMessage('Student deleted');
      await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <main>
      <header>
        <p className="eyebrow">FSD WORKSHOP · EXPERIMENT 12</p>
        <h1>Student Management System</h1>
        <p className="muted">Add and manage student records in MongoDB.</p>
      </header>
      {message && <p className="notice" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <section><h2>Add a student</h2><StudentForm onAdd={add} busy={busy} /></section>
      <section><h2>Students <span className="count">{students.length}</span></h2>
        <StudentList students={students} onDelete={remove} busy={busy} loading={loading} />
      </section>
    </main>
  );
}
