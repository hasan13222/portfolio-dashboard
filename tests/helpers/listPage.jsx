import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { API, envelope, record, server } from "./server";
import { renderPage } from "./render";

/** Fills antd inputs by placeholder. `change` works for text and date inputs alike. */
export const fill = (values) => {
  for (const [placeholder, value] of Object.entries(values)) {
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
  }
};

/**
 * Shared contract for the list pages (Education, Experience, Skills, Projects): they render
 * GET /api/<resource> and add / edit / delete through the matching endpoints.
 *
 * - `item`: one stored document as the server returns it, used for the list and the edit form.
 * - `shown`: text from `item` the card must display.
 * - `form`: placeholder -> field name, for every input in the modal.
 * - `editForm`: what the edit form should hold for `item` (by placeholder), when it differs from `item`.
 * - `newValues`: placeholder -> value to type when adding.
 * - `listPath`: the GET the page lists from, when it isn't `/api/<resource>` (Projects reads `/all`).
 */
export const describeListPage = ({ Page, resource, noun, addButton, item, shown, form, editForm, newValues, listPath }) => {
  const path = `/api/${resource}`;
  const getPath = listPath ?? path;
  const toBody = (byPlaceholder) =>
    Object.fromEntries(Object.entries(byPlaceholder).map(([ph, v]) => [form[ph], v]));

  describe(`${noun} page`, () => {
    const setup = (items = [item]) => {
      const gets = record("GET", getPath, () => envelope(items));
      const utils = renderPage(<Page />);
      return { gets, user: userEvent.setup(), ...utils };
    };

    it(`lists the items from GET ${getPath}`, async () => {
      setup();
      for (const text of shown) expect(await screen.findByText(text, { exact: false })).toBeInTheDocument();
    });

    it("renders nothing when the list is empty", async () => {
      const { gets, container } = setup([]);
      await waitFor(() => expect(gets).toHaveLength(1));
      expect(container.querySelector(".items").children).toHaveLength(0);
    });

    it(`adds an item with POST ${path}, then refetches`, async () => {
      const { gets, user } = setup();
      const posts = record("POST", path, ({ body }) => envelope({ _id: "new", ...body }));

      await user.click(screen.getByRole("button", { name: addButton }));
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText(`Add ${noun}`)).toBeInTheDocument();
      // The add form starts empty.
      for (const ph of Object.keys(form)) expect(screen.getByPlaceholderText(ph)).toHaveValue("");

      fill(newValues);
      await user.click(within(dialog).getByRole("button", { name: "Save" }));

      await waitFor(() => expect(posts).toHaveLength(1));
      expect(posts[0].body).toEqual(expect.objectContaining(toBody(newValues)));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith(`${noun} Added successfully`));
      await waitFor(() => expect(gets).toHaveLength(2));
    });

    it("does not report success when the POST fails", async () => {
      const { user } = setup();
      server.use(http.post(`${API}${path}`, () => HttpResponse.json({ success: false }, { status: 400 })));

      await user.click(screen.getByRole("button", { name: addButton }));
      fill(newValues);
      await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Save" }));
      await new Promise((r) => setTimeout(r, 100));
      expect(window.alert).not.toHaveBeenCalled();
    });

    it(`edits an item with PATCH ${path}/:id, prefilled with its values`, async () => {
      const { gets, user } = setup();
      const patches = record("PATCH", `${path}/:id`, () => envelope(item, { statusCode: 200 }));

      await user.click(await screen.findByRole("button", { name: "edit" }));
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText(`Update ${noun}`)).toBeInTheDocument();
      for (const [ph, value] of Object.entries(editForm ?? {})) {
        expect(screen.getByPlaceholderText(ph)).toHaveValue(value);
      }

      fill(newValues);
      await user.click(within(dialog).getByRole("button", { name: "Save" }));

      await waitFor(() => expect(patches).toHaveLength(1));
      expect(patches[0].url).toBe(`${path}/${item._id}`);
      expect(patches[0].body).toEqual(expect.objectContaining(toBody(newValues)));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith(`${noun} updated successfully`));
      await waitFor(() => expect(gets).toHaveLength(2));
    });

    // KNOWN BUG: the edit branch checks `if (updated)`, which is always truthy (an RTK result
    // object), so a failed PATCH still closes the modal and alerts success. Check `.data` instead.
    it.fails("does not report success when the PATCH fails", async () => {
      const { user } = setup();
      server.use(http.patch(`${API}${path}/:id`, () => HttpResponse.json({ success: false }, { status: 400 })));

      await user.click(await screen.findByRole("button", { name: "edit" }));
      await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Save" }));
      await new Promise((r) => setTimeout(r, 100));
      expect(window.alert).not.toHaveBeenCalled();
    });

    it("closes the modal with Cancel", async () => {
      const { user } = setup();
      await user.click(screen.getByRole("button", { name: addButton }));
      const dialog = await screen.findByRole("dialog");
      await user.click(within(dialog).getByRole("button", { name: "Close" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it(`deletes an item with DELETE ${path}/:id, then refetches`, async () => {
      const { gets, user } = setup();
      const deletes = record("DELETE", `${path}/:id`, () => envelope(item, { statusCode: 200 }));

      await user.click(await screen.findByRole("button", { name: "delete" }));
      await waitFor(() => expect(deletes).toHaveLength(1));
      expect(deletes[0].url).toBe(`${path}/${item._id}`);
      await waitFor(() => expect(gets).toHaveLength(2));
    });
  });
};
