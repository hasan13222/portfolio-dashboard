import { Button, Form, Input, Modal, Switch, Tag } from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteFilled,
  EditFilled,
  MinusCircleOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import {
  useCreateProjectsMutation,
  useDeleteProjectsMutation,
  useGetAllProjectsQuery,
  useReorderProjectsMutation,
  useToggleProjectActiveMutation,
  useUpdateProjectsMutation,
} from "../redux/api/projectsApi";
import { useState } from "react";
import { toFeatureList, toFeatureString } from "../utils/features";

const Projects = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState("");

  const [form] = Form.useForm();

  // Every project, hidden ones included; the public site only gets the active ones.
  const { data: projects, isFetching } = useGetAllProjectsQuery();
  const [addProjects] = useCreateProjectsMutation();
  const [updateProjects] = useUpdateProjectsMutation();
  const [deleteProjects] = useDeleteProjectsMutation();
  const [toggleProjectActive] = useToggleProjectActiveMutation();
  const [reorderProjects, { isLoading: isReordering }] =
    useReorderProjectsMutation();
  // After a move the list is stale until the refetch lands; block moves until then.
  const moveLocked = isReordering || isFetching;

  const list = projects?.data ?? [];

  async function toggleActive(item, isActive) {
    const result = await toggleProjectActive({ id: item._id, isActive });
    if (result.error) {
      alert("Could not change the project's visibility");
    }
  }

  async function move(index, step) {
    const target = index + step;
    // The buttons are disabled at the ends too; this keeps the function safe on its own.
    if (target < 0 || target >= list.length) return;
    const ids = list.map((p) => p._id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const result = await reorderProjects(ids);
    if (result.error) {
      alert("Could not reorder the projects");
    }
  }

  async function onFinish(formValues) {
    // The form edits features as a list; the server stores them as one "_b"-separated string.
    const values = {
      ...formValues,
      features: toFeatureString(formValues.features),
    };
    if (editMode) {
      const updatedProjects = await updateProjects({
        id: editId,
        body: values,
      });
      if (updatedProjects) {
        setIsModalOpen(false);
        alert("Projects updated successfully");
      }
    } else {
      const addedProjects = await addProjects(values);
      if (addedProjects.data) {
        setIsModalOpen(false);
        alert("Projects Added successfully");
      }
    }
  }
  const showModal = () => {
    setIsModalOpen(true);
  };
  const handleOk = () => {
    setIsModalOpen(false);
  };
  const handleCancel = () => {
    setIsModalOpen(false);
  };
  const updateHandler = (id, item) => {
    setEditMode(true);
    setEditId(id);
    form.setFieldsValue({
      ...item,
      features: toFeatureList(item.features),
    });
    setIsModalOpen(true);
  };
  return (
    <div>
      <Button
        onClick={() => {
          setEditMode(false);
          form.setFieldsValue({
            name: "",
            picture: "",
            description: "",
            live_link: "",
            code_link: "",
            features: [],
          });
          showModal(true);
        }}
        style={{ marginBottom: 15 }}
        type="primary"
      >
        + Add Projects
      </Button>

      <Modal
        title={editMode ? "Update Projects" : "Add Projects"}
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        footer={null}
      >
        <Form
          form={form}
          initialValues={{}}
          onFinish={onFinish}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: 10,
          }}
          layout="vertical"
        >
          <Form.Item name="name" label="Name">
            <Input placeholder="Name" />
          </Form.Item>
          <Form.Item name="picture" label="Picture">
            <Input placeholder="Picture" />
          </Form.Item>
          <Form.Item name="live_link" label="Live Link">
            <Input placeholder="Live Link" />
          </Form.Item>
          <Form.Item name="code_link" label="Code Link">
            <Input placeholder="Code Link" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input placeholder="Description" />
          </Form.Item>

          <Form.Item label="Features" style={{ gridColumn: "1 / -1" }}>
            <Form.List name="features">
              {(fields, { add, remove }) => (
                <>
                  {fields.map((field, index) => (
                    <div
                      key={field.key}
                      style={{ display: "flex", gap: 8, marginBottom: 8 }}
                    >
                      <Form.Item name={field.name} noStyle>
                        <Input placeholder={`Feature ${index + 1}`} />
                      </Form.Item>
                      <Button
                        aria-label={`Remove feature ${index + 1}`}
                        icon={<MinusCircleOutlined />}
                        onClick={() => remove(field.name)}
                      />
                    </div>
                  ))}
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    onClick={() => add("")}
                  >
                    Add feature
                  </Button>
                </>
              )}
            </Form.List>
          </Form.Item>

          <Form.Item>
            <Button htmlType="submit" type="primary">
              Save
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      <div className="items">
        {list.map((item, index) => {
          const active = item.isActive !== false;
          const features = toFeatureList(item.features);
          return (
            <div
              style={{
                marginBottom: 15,
                border: "1px solid gainsboro",
                borderRadius: "5px",
                padding: "10px",
                opacity: active ? 1 : 0.55,
              }}
              key={item._id}
              data-testid="project-card"
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <Button
                  aria-label="Move up"
                  icon={<ArrowUpOutlined />}
                  disabled={index === 0 || moveLocked}
                  onClick={() => move(index, -1)}
                />
                <Button
                  aria-label="Move down"
                  icon={<ArrowDownOutlined />}
                  disabled={index === list.length - 1 || moveLocked}
                  onClick={() => move(index, 1)}
                />
                <Switch
                  aria-label="Active"
                  checked={active}
                  checkedChildren="Active"
                  unCheckedChildren="Hidden"
                  onChange={(checked) => toggleActive(item, checked)}
                />
                {!active && <Tag>Hidden on site</Tag>}
                {item.name && <strong>{item.name}</strong>}
              </div>
              <h2>
                <img
                  style={{ width: "100%", objectFit: "contain" }}
                  src={item.picture}
                  alt=""
                />
                <Button onClick={() => updateHandler(item._id, item)}>
                  <EditFilled />
                </Button>
                <Button
                  style={{ color: "red" }}
                  onClick={() => deleteProjects(item._id)}
                >
                  <DeleteFilled />
                </Button>
              </h2>
              <p style={{ marginBottom: 8 }}>{item.description}</p>
              {features.length > 0 && (
                <ul aria-label="Features" style={{ marginBottom: 8 }}>
                  {features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              )}
              <p>Live Link: {item.live_link}</p>
              <p>Code Link: {item.code_link}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Projects;
