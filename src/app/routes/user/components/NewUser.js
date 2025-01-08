import React, { Component } from 'react';
import Button from '@material-ui/core/Button';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import Slide from '@material-ui/core/Slide';
import TextField from '@material-ui/core/TextField';
import MenuItem from '@material-ui/core/MenuItem';
import { KeyboardDatePicker, MuiPickersUtilsProvider } from '@material-ui/pickers';
import MomentUtils from '@date-io/moment';
import FormControl from '@material-ui/core/FormControl';
import InputLabel from '@material-ui/core/InputLabel';
import Input from '@material-ui/core/Input';
import { FormHelperText } from '@material-ui/core';
import CircularProgress from '@material-ui/core/CircularProgress';
import { getRoles } from '../../../../actions/Role';
import { addUser, searchUser } from '../../../../actions/User';
import { onlyDate } from '../../../../util/TimeConverter';
import { getCheckpoints } from '../../../../actions/Checkpoint';

class NewUser extends Component {
  constructor(props) {
    super(props);
    this.state = {
      detail: {
        id: '',
        full_name: '',
        id_ms: '',
        phone_no: '',
        gender: 'M',
        dob: '1990-01-01',
        id_role: '',
        id_checkpoint: ''
      },
      processing: false,
      error: {},
      roleOptions: [],
      checkpoints: []
    };
  }

  componentDidMount = async () => {
    const { data: roleOptions } = await getRoles();
    const { data: checkpoints } = await getCheckpoints({ page: 1, limit: 10 });
    this.setState({ roleOptions, checkpoints });
  };

  handleInputChange = (e) => {
    const { name, value } = e.target;
    this.setState((prevState) => ({
      ...prevState,
      detail: {
        ...prevState.detail,
        [name]: value
      }
    }));
  };

  handleDateChange = (dob) => {
    this.setState((prevState) => ({
      ...prevState,
      detail: {
        ...prevState.detail,
        dob
      }
    }));
  };

  handleChange = (name) => (event) => {
    const { value } = event.target;
    this.setState((prevState) => ({
      ...prevState,
      detail: {
        ...prevState.detail,
        [name]: value
      }
    }));
  };

  uploadFileHandler = (e) => {
    const profile_picture = e.target.files[0];
    this.setState((prevState) => ({
      ...prevState,
      detail: {
        ...prevState.detail,
        profile_picture
      }
    }));
  };

  validateForm = async () => {
    const { detail, error } = this.state;
    const {
      id, full_name, phone_no, id_role, id_checkpoint, profile_picture
    } = detail;

    if (!id) {
      error.id = 'Silakan masukkan ID MS';
    } else if (id.length < 3 || id.length > 10) {
      error.id = 'Panjang ID MS antara 3 sampai 10 karakter';
    } else {
      const { total } = await searchUser({ id });
      if (total !== 0) error.id = 'ID sudah digunakan user lain';
      else error.id = false;
    }

    if (!full_name) {
      error.full_name = 'Silakan masukkan nama lengkap';
    } else if (full_name.length > 300 || full_name.length < 3) {
      error.full_name = 'Panjang nama lengkap 3 sampai 300 karakter';
    } else {
      error.full_name = false;
    }

    if (!phone_no) {
      error.phone_no = 'Silakan masukkan nomor handphone';
    } else if (!phone_no.startsWith('628')) {
      error.phone_no = 'Nomor handphone yang dimasukkan diawali dengan 628';
    } else if (phone_no.length < 10 || phone_no.length > 17) {
      error.phone_no = 'Panjang nomor handphone 10 sampai 17 karakter';
    } else {
      const { total } = await searchUser({ phone_no });
      if (total !== 0) error.phone_no = 'Nomor telepon sudah digunakan user lain';
      else error.phone_no = false;
    }

    if (profile_picture && profile_picture.name && !profile_picture.name.toLowerCase().endsWith('.jpg')) {
      error.profile_picture = 'Silakan unggah gambar dengan format .jpg';
    } else {
      error.profile_picture = false;
    }

    if (!id_role) {
      error.role = 'Silakan tentukan wewenang';
    } else {
      error.role = false;
    }

    if (!id_checkpoint) {
      error.checkpoint = 'Silakan tentukan checkpoint';
    } else {
      error.checkpoint = false;
    }

    error.form = !(!error.id && !error.full_name && !error.phone_no && !error.profile_picture && !error.role && !error.checkpoint);
    this.setState({ error });
  };

  handleAdd = async () => {
    this.setState({ processing: true });
    await this.validateForm();
    const { detail, error } = this.state;

    if (error.form) {
      this.setState({ processing: false });
      return false;
    }

    const { refresh } = this.props;
    const payload = new FormData();
    payload.append('id', detail.id);
    payload.append('full_name', detail.full_name);
    payload.append('gender', detail.gender);
    payload.append('dob', onlyDate(detail.dob));
    payload.append('id_role', detail.id_role);
    payload.append('id_checkpoint', detail.id_checkpoint);
    payload.append('phone_no', detail.phone_no);
    if (detail.profile_picture) {
      payload.append('image', detail.profile_picture);
    }
    const { status, message } = await addUser(payload);
    this.setState({ processing: false });
    if (status) {
      refresh();
      this.handleRequestClose();
      return true;
    }
    alert(message);
    return false;
  };

  handleRequestClose = () => {
    const { openNew } = this.props;
    openNew(false);
  };

  render(ctx) {
    const {
      roleOptions, checkpoints, detail, error, processing
    } = this.state;
    let dialogAction = (
      <DialogActions>
        <Button onClick={this.handleRequestClose} color="default">
          Tutup
        </Button>
        <Button onClick={this.handleAdd} color="primary">
          Tambahkan
        </Button>
      </DialogActions>
    );
    if (processing) {
      dialogAction = (
        <DialogActions>
          <CircularProgress />
        </DialogActions>
      );
    }
    const dialogContent = (
      <DialogContent>
        <form className="row" noValidate autoComplete="off">
          <div className="col-12">
            <TextField
              id="id"
              label="ID MS"
              name="id"
              placeholder="3 - 10 characters ID"
              value={detail.id}
              onChange={this.handleInputChange}
              margin="normal"
              fullWidth
              required
              error={!!error.id}
              helperText={error.id}
            />
          </div>
          <div className="col-12">
            <TextField
              id="full_name"
              label="Nama Lengkap"
              name="full_name"
              placeholder="Nama lengkap user, 3 - 300 karakter"
              value={detail.full_name}
              onChange={this.handleInputChange}
              margin="normal"
              fullWidth
              required
              error={!!error.full_name}
              helperText={error.full_name}
            />
          </div>
          <div className="col-12">
            <MuiPickersUtilsProvider utils={MomentUtils}>
              <KeyboardDatePicker
                label="Tanggal Lahir"
                id="dob"
                name="dob"
                margin="normal"
                disableFuture
                fullWidth
                format="DD-MM-YYYY"
                value={detail.dob}
                onChange={this.handleDateChange}
                required
              />
            </MuiPickersUtilsProvider>
          </div>
          <div className="col-12">
            <TextField
              id="gender"
              label="Jenis Kelamin"
              margin="normal"
              value={detail.gender}
              onChange={this.handleChange('gender')}
              required
              fullWidth
              select
            >
              <MenuItem key="M" value="M">
                Laki-laki
              </MenuItem>
              <MenuItem key="F" value="F">
                Perempuan
              </MenuItem>
            </TextField>
          </div>
          <div className="col-12">
            <TextField
              id="phone_no"
              name="phone_no"
              label="Nomor Telepon"
              value={detail.phone_no}
              onChange={this.handleInputChange}
              placeholder="628..... 10 - 17 karakter"
              margin="normal"
              required
              fullWidth
              error={!!error.phone_no}
              helperText={error.phone_no}
            />
          </div>
          <div className="col-12">
            <TextField
              id="id_role"
              name="id_role"
              select
              label="Wewenang"
              value={detail.id_role}
              onChange={this.handleChange('id_role')}
              margin="normal"
              required
              fullWidth
              error={!!error.role}
              helperText={error.role}
            >
              {roleOptions.map((option) => (
                <MenuItem key={option.id} value={option.id}>
                  {option.name}
                </MenuItem>
              ))}
            </TextField>
          </div>
          <div className="col-12">
            <TextField
              id="id_checkpoint"
              name="id_checkpoint"
              label="Checkpoint"
              value={detail.id_checkpoint}
              margin="normal"
              onChange={this.handleChange('id_checkpoint')}
              error={!!error.checkpoint}
              helperText={error.checkpoint}
              required
              fullWidth
              select
            >
              {checkpoints.map((role) => (
                <MenuItem key={role.id} value={role.id}>
                  {role.name}
                </MenuItem>
              ))}
            </TextField>
          </div>
          <div className="col-12">
            <FormControl style={{ marginTop: '16px' }} fullWidth margin="normal">
              <InputLabel htmlFor="profile_picture" shrink>
                Gambar Profil
              </InputLabel>
              <Input
                type="file"
                name="profile_picture"
                id="profile_picture"
                inputProps={{ accept: '.jpg,image/jpg' }}
                error={!!error.profile_picture}
                onChange={this.uploadFileHandler} />
              <FormHelperText
                id="component-error-text"
                error={!!error.profile_picture}>
                {error.profile_picture}
              </FormHelperText>
            </FormControl>
          </div>
        </form>
      </DialogContent>
    );
    return (
      <Dialog
        open
        TransitionComponent={Slide}
        onClose={this.handleRequestClose}
        maxWidth="sm"
      >
        <DialogTitle>Tambah Anggota Baru</DialogTitle>
        {dialogContent}
        {dialogAction}
      </Dialog>
    );
  }
}

export default NewUser;
