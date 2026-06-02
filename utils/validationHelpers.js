const mapValidationErrors = (errors) => {
    return errors.array().reduce((acc, error) => {
        if (!acc[error.path]) {
            acc[error.path] = error.msg;
        }
        return acc;
    }, {});
};

module.exports = { mapValidationErrors };